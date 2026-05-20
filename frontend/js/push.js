async function subscribePush() {
    if (!('serviceWorkerRegistration' in navigator)) return;
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (sub) return;

    try {
        const vapid = await api.push.getKey();
        sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(vapid.publicKey),
        });
        const raw = sub.toJSON();
        await api.push.subscribe({
            endpoint: raw.endpoint,
            keys: { p256dh: raw.keys.p256dh, auth: raw.keys.auth },
        });
        console.log('Push subscribed');
    } catch (e) {
        console.log('Push subscribe skipped:', e.message);
    }
}

function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}
