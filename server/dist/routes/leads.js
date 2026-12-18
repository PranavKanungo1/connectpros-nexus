import { Router } from 'express';
import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { authRequired } from '../auth.js';
const router = Router();
const here = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(here, '..', 'data', 'lead-management.json');
fs.mkdirSync(path.dirname(dataFile), { recursive: true });
if (!fs.existsSync(dataFile))
    fs.writeFileSync(dataFile, '[]');
const read = () => JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const write = (rows) => fs.writeFileSync(dataFile, JSON.stringify(rows, null, 2));
const categoryKeywords = {
    'Website Development': ['cafe', 'restaurant', 'hotel', 'beauty salon', 'gym', 'clothing store', 'real estate agency', 'clinic', 'coaching institute', 'local shop'],
    'App Development': ['cafe', 'restaurant', 'hotel', 'gym', 'clothing store', 'local shop'],
    'SEO': ['cafe', 'restaurant', 'hotel', 'beauty salon', 'gym', 'clinic', 'coaching institute', 'real estate agency'],
    'Graphic Design': ['cafe', 'restaurant', 'beauty salon', 'gym', 'clothing store', 'real estate agency'],
    'Social Media Management': ['cafe', 'restaurant', 'beauty salon', 'gym', 'clothing store', 'hotel'],
    'UI/UX Design': ['cafe', 'restaurant', 'hotel', 'clothing store', 'real estate agency'],
    'Digital Marketing': ['cafe', 'restaurant', 'hotel', 'beauty salon', 'gym', 'clinic', 'coaching institute'],
    'Content Writing': ['cafe', 'restaurant', 'hotel', 'clinic', 'coaching institute', 'real estate agency'],
    'Video Editing': ['cafe', 'restaurant', 'hotel', 'beauty salon', 'gym', 'clothing store'],
};
async function googleJson(url) {
    const response = await fetch(url);
    if (!response.ok)
        throw new Error(`Business provider returned HTTP ${response.status}`);
    return await response.json();
}
router.post('/leads/discover', authRequired, async (req, res) => {
    const parsed = z.object({ location: z.string().trim().min(2).max(200), radius: z.number().min(5).max(50), expertise: z.array(z.string()).min(1) }).safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid discovery request', details: parsed.error.flatten() });
    const key = process.env.GOOGLE_PLACES_API_KEY;
    if (!key) {
        if ((process.env.DEMO_MODE || 'true').toLowerCase() === 'false') {
            return res.status(503).json({ error: 'Business discovery is not configured', required: ['GOOGLE_PLACES_API_KEY', 'GOOGLE_GEOCODING_API_KEY (or GOOGLE_PLACES_API_KEY)'] });
        }
        const service = parsed.data.expertise.join(', ');
        const demoBusinesses = [
            { id: 'demo-cafe-blue', name: 'Blue Door Cafe', category: 'Cafe', website: null, phone: null, address: `Central area, ${parsed.data.location}` },
            { id: 'demo-salon-bloom', name: 'Bloom & Beauty Studio', category: 'Salon', website: 'https://example.com', phone: null, address: `Market road, ${parsed.data.location}` },
            { id: 'demo-gym-fit', name: 'FitLine Fitness Studio', category: 'Gym', website: null, phone: null, address: `Sports complex, ${parsed.data.location}` },
            { id: 'demo-store-thread', name: 'The Thread Clothing Co.', category: 'Clothing Store', website: null, phone: null, address: `Main street, ${parsed.data.location}` },
            { id: 'demo-clinic-care', name: 'CarePoint Clinic', category: 'Clinic', website: 'https://example.com', phone: null, address: `Hospital road, ${parsed.data.location}` },
            { id: 'demo-academy-learn', name: 'LearnAhead Coaching', category: 'Coaching Institute', website: null, phone: null, address: `Education district, ${parsed.data.location}` },
        ];
        const leads = demoBusinesses.map((b, index) => ({
            id: b.id,
            businessName: b.name,
            category: b.category,
            address: b.address,
            phone: b.phone,
            website: b.website,
            email: null,
            mapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name} ${parsed.data.location}`)}`,
            socialLinks: [],
            serviceMatch: service,
            relevanceScore: 86 - index * 4,
            reason: 'Demo-only scenario for presentation. Public availability and service opportunity have not been verified.',
            demo: true,
        }));
        return res.json({ leads, source: 'Demo data', demo: true, location: parsed.data.location, notice: 'Demo businesses are fictional presentation examples and are not verified business records.' });
    }
    try {
        const geoKey = process.env.GOOGLE_GEOCODING_API_KEY || key;
        const geo = await googleJson(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(parsed.data.location)}&key=${geoKey}`);
        if (geo.status === 'ZERO_RESULTS')
            return res.status(404).json({ error: 'Location could not be geocoded' });
        if (geo.status !== 'OK')
            return res.status(502).json({ error: 'Geocoding provider error', providerStatus: geo.status });
        const { lat, lng } = geo.results[0].geometry.location;
        const keywords = [...new Set(parsed.data.expertise.flatMap(e => categoryKeywords[e] || []))];
        if (!keywords.length)
            return res.json({ leads: [], message: 'No supported business categories are mapped to the selected expertise.' });
        const radiusMeters = Math.round(parsed.data.radius * 1000);
        const found = new Map();
        for (const keyword of keywords.slice(0, 12)) {
            const nearby = await googleJson(`https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=${radiusMeters}&keyword=${encodeURIComponent(keyword)}&key=${key}`);
            if (nearby.status === 'REQUEST_DENIED' || nearby.status === 'OVER_QUERY_LIMIT')
                return res.status(502).json({ error: 'Business discovery provider rejected the request', providerStatus: nearby.status, providerMessage: nearby.error_message });
            if (nearby.status === 'ZERO_RESULTS')
                continue;
            for (const place of nearby.results || []) {
                if (place.place_id && !found.has(place.place_id)) {
                    found.set(place.place_id, { ...place, keyword });
                }
            }
        }
        const leads = [];
        for (const place of [...found.values()].slice(0, 50)) {
            const detail = await googleJson(`https://maps.googleapis.com/maps/api/place/details/json?place_id=${place.place_id}&fields=name,formatted_address,international_phone_number,website,url,types&key=${key}`);
            if (detail.status !== 'OK')
                continue;
            const d = detail.result;
            const evidence = [];
            let score = 55;
            const expertise = parsed.data.expertise.join(', ');
            if (!d.website && parsed.data.expertise.some(e => ['Website Development', 'App Development', 'SEO', 'UI/UX Design'].includes(e))) {
                evidence.push('No public website is listed in the business profile.');
                score += 22;
            }
            if (place.rating)
                score += Math.min(8, Math.round(place.rating));
            if (d.international_phone_number)
                score += 5;
            const reasons = evidence.length ? evidence : ['The business is nearby and publicly categorized for potential professional outreach.'];
            leads.push({
                id: place.place_id,
                businessName: d.name || place.name,
                category: place.types?.[0]?.replace(/_/g, ' ') || place.keyword,
                address: d.formatted_address || place.vicinity || null,
                phone: d.international_phone_number || null,
                website: d.website || null,
                email: null,
                mapsUrl: d.url || `https://www.google.com/maps/place/?q=place_id:${place.place_id}`,
                socialLinks: [],
                serviceMatch: expertise,
                relevanceScore: Math.min(99, score),
                reason: reasons.join(' '),
                evidenceOnly: evidence,
            });
        }
        res.json({ leads: leads.sort((a, b) => b.relevanceScore - a.relevanceScore), source: 'Google Places API', location: geo.results[0].formatted_address });
    }
    catch (error) {
        res.status(502).json({ error: 'Business discovery failed', details: error instanceof Error ? error.message : 'Unknown provider error' });
    }
});
router.get('/leads/manage', authRequired, (req, res) => {
    res.json({ leads: read().filter(r => r.userId === req.user.id) });
});
router.post('/leads/manage', authRequired, (req, res) => {
    const parsed = z.object({ placeId: z.string().min(1), lead: z.record(z.string(), z.any()), status: z.enum(['saved', 'contacted', 'interested', 'converted', 'removed']), notes: z.string().max(5000).default('') }).safeParse(req.body);
    if (!parsed.success)
        return res.status(400).json({ error: 'Invalid lead state' });
    const rows = read();
    const existing = rows.find(r => r.userId === req.user.id && r.placeId === parsed.data.placeId);
    if (existing) {
        Object.assign(existing, { status: parsed.data.status, notes: parsed.data.notes, updatedAt: new Date().toISOString(), lead: parsed.data.lead });
    }
    else
        rows.push({ id: crypto.randomUUID(), userId: req.user.id, placeId: parsed.data.placeId, status: parsed.data.status, notes: parsed.data.notes, updatedAt: new Date().toISOString(), lead: parsed.data.lead });
    write(rows);
    res.json({ lead: existing || rows[rows.length - 1] });
});
router.delete('/leads/manage/:placeId', authRequired, (req, res) => {
    const placeId = String(req.params.placeId);
    const rows = read();
    const next = rows.filter(r => !(r.userId === req.user.id && r.placeId === placeId));
    if (next.length === rows.length)
        return res.status(404).json({ error: 'Lead not found' });
    write(next);
    res.status(204).send();
});
export default router;
