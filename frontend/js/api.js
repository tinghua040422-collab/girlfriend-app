const API_BASE = location.origin + '/api';

const api = {
    async get(path) {
        const res = await fetch(API_BASE + path);
        if (!res.ok) throw new Error(res.statusText);
        return res.json();
    },
    async post(path, data) {
        const res = await fetch(API_BASE + path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(res.statusText);
        return res.json();
    },
    async put(path, data) {
        const res = await fetch(API_BASE + path, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(res.statusText);
        return res.json();
    },
    async delete(path) {
        const res = await fetch(API_BASE + path, { method: 'DELETE' });
        if (!res.ok) throw new Error(res.statusText);
        return res.json();
    },

    todos: {
        list(cat) { return api.get('/todos' + (cat && cat !== 'all' ? '?category=' + cat : '')); },
        create(data) { return api.post('/todos', data); },
        update(id, data) { return api.put('/todos/' + id, data); },
        delete(id) { return api.delete('/todos/' + id); },
    },
    courses: {
        list() { return api.get('/courses'); },
        create(data) { return api.post('/courses', data); },
        update(id, data) { return api.put('/courses/' + id, data); },
        delete(id) { return api.delete('/courses/' + id); },
    },
    weather: {
        get() { return api.get('/weather'); },
    },
    quote: {
        get() { return api.get('/quote'); },
    },
    push: {
        subscribe(data) { return api.post('/push/subscribe', data); },
        getKey() { return api.get('/push/vapid_public_key'); },
    },
    schoolWeek: {
        get() { return api.get('/school-week'); },
    },
    period: {
        records() { return api.get('/period/records'); },
        add(date) { return api.post('/period/records', {date: date}); },
        delete(id) { return api.delete('/period/records/' + id); },
        analysis() { return api.get('/period/analysis'); },
    },
    foods: {
        list(params) { return api.get('/foods' + (params || '')); },
        categories() { return api.get('/foods/categories'); },
    },
    settings: {
        getAll() { return api.get('/settings'); },
        get(key) { return api.get('/settings/' + key); },
        set(key, value) { return api.put('/settings/' + key + '?value=' + encodeURIComponent(value), {}); },
    },
    presets: {
        list() { return api.get('/presets'); },
        create(name, items) { return api.post('/presets', {name: name, items: JSON.stringify(items)}); },
        delete(id) { return api.delete('/presets/' + id); },
    },
    wheel: {
        list() { return api.get('/wheel'); },
        spin(count, category) { return api.get('/wheel/spin?count=' + (count || 20) + (category ? '&category=' + encodeURIComponent(category) : '')); },
        add(name, category) { return api.post('/wheel', {name: name, category: category || '其他'}); },
        delete(id) { return api.delete('/wheel/' + id); },
        categories() { return api.get('/wheel/categories'); },
        catalog() { return api.get('/wheel/catalog'); },
    },
};
