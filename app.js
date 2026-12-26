'use strict';
const $ = id => document.getElementById(id);
let gps = null, imageUrl = null, thumbs = [], selection = 0;
$('photos').addEventListener('change', async event => {
 const current = ++selection, files = [...event.target.files]; gps = null; $('locate').disabled = true;
 thumbs.forEach(url => URL.revokeObjectURL(url)); thumbs = []; $('thumbs').replaceChildren();
 $('photo-summary').textContent = files.length ? `Reading ${files.length} photos…` : 'No photos selected';
 const dates = []; let foundGps = null;
 for (const file of files) {
  if (current !== selection) return;
  if (thumbs.length < 5) { const url = URL.createObjectURL(file); thumbs.push(url); const img = document.createElement('img'); img.src = url; img.alt = ''; $('thumbs').append(img); }
  try { const meta = await exifr.parse(file, {gps:true, exif:true}); if (meta?.DateTimeOriginal instanceof Date && !isNaN(meta.DateTimeOriginal)) dates.push(meta.DateTimeOriginal); if (!foundGps && Number.isFinite(meta?.latitude) && Number.isFinite(meta?.longitude)) foundGps = [meta.latitude, meta.longitude]; } catch (_) { /* unsupported or stripped metadata */ }
 }
 if (current !== selection) return;
 gps = foundGps; dates.sort((a,b) => a-b);
 if (dates.length) { const format = d => d.toLocaleDateString(undefined, {month:'short', year:'numeric'}); $('dates').value = format(dates[0]) === format(dates.at(-1)) ? format(dates[0]) : `${format(dates[0])} – ${format(dates.at(-1))}`; }
 $('locate').disabled = !gps;
 $('photo-summary').textContent = files.length ? `${files.length} selected · ${dates.length ? 'dates found' : 'no dates found'} · ${gps ? 'GPS available' : 'no GPS found'}` : 'No photos selected';
});
$('locate').addEventListener('click', async () => {
 if (!gps) return; const current = selection, coordinates = gps; $('locate').disabled = true; $('location-status').textContent = 'Sending coordinates to OpenStreetMap…';
 try { const url = new URL('https://nominatim.openstreetmap.org/reverse'); url.search = new URLSearchParams({format:'jsonv2',lat:coordinates[0],lon:coordinates[1],zoom:'10',addressdetails:'1'}); const r = await fetch(url, {credentials:'omit', referrerPolicy:'no-referrer'}); if (!r.ok) throw Error(); const d = await r.json(); const a = d.address || {}; const place = [a.city || a.town || a.village || a.municipality || a.county || a.state, a.country].filter(Boolean).join(', '); if (!place) throw Error(); if (current === selection) { $('destination').value = place; $('location-status').textContent = 'Suggested from photo GPS. You can edit this place.'; } } catch (_) { if (current === selection) $('location-status').textContent = 'Location lookup failed. Enter your destination manually.'; } finally { if (current === selection) $('locate').disabled = !gps; }
});
$('puter-signin').addEventListener('click', async () => {
 if (typeof puter === 'undefined' || !puter.auth?.signIn) { $('signin-status').textContent = 'Puter did not load. Check your connection and try again.'; return; }
 try {
  $('signin-status').textContent = 'Opening Puter sign-in. If it is blank, close it and try in Safari.';
  await puter.auth.signIn();
  $('signin-status').textContent = 'Signed in! You can now generate a wallpaper.';
 } catch (e) {
  $('signin-status').textContent = 'Sign-in did not finish. Close the window and try again in Safari; allow pop-ups if prompted.';
 }
});
$('generate').addEventListener('click', async () => {
 const destination = $('destination').value.trim(), dates = $('dates').value.trim();
 const reference = $('photo-consent').checked ? $('photos').files?.[0] : null;
 if ($('photo-consent').checked && !reference) { $('status').textContent = 'Choose a photo first, or uncheck the reference option.'; return; }
 if (reference && !['image/jpeg','image/png','image/webp','image/gif'].includes(reference.type)) { $('status').textContent = 'Puter requires a JPEG, PNG, WebP or GIF reference. Please choose a compatible photo.'; return; }
 if (!reference && !destination) { $('status').textContent = 'Enter a destination or select a reference photo.'; $('destination').focus(); return; }
 if (typeof puter === 'undefined' || !puter.ai?.txt2img) { $('status').textContent = 'Puter did not load. Check your internet connection and reopen the app.'; return; }
 $('generate').disabled = true; $('status').textContent = 'Creating your wallpaper… this can take a few minutes.';
 const prompt = `Create a vertical iPhone wallpaper as extremely low-resolution retro pixel art, as if drawn on a 64 by 96 pixel canvas and enlarged with nearest-neighbor scaling. Use large obvious square pixels, simple chunky shapes and a limited color palette; no tiny pixels, smooth gradients, anti-aliasing, or photorealism. ${reference ? 'Use the provided photo as the main reference. Faithfully preserve its subjects, composition, colors, and distinctive features; simplify them into pixel art. Do not replace the scene with generic landmarks.' : `Illustrate the scenery of ${destination}.`} ${destination ? `Location context (secondary only): ${destination}.` : ''} ${dates ? `Trip dates: ${dates}.` : ''} No text, logos, or borders. Keep the upper portion suitable for an iPhone clock.`;
 const noticeTimer = setTimeout(() => { $('status').textContent = 'Still waiting. If Puter is blank, close it and try Safari. A generation request may still complete or use allowance; check before retrying.'; }, 45000);
 try {
  const options = {ratio:{w:2,h:3}};
  if (reference) options.input_images = [reference];
  const result = await puter.ai.txt2img(prompt, options);
  const src = result?.src;
  if (typeof src !== 'string' || !/^(https:\/\/|blob:|data:image\/)/i.test(src)) throw Error('Puter returned no usable image.');
  if (imageUrl?.startsWith('blob:')) URL.revokeObjectURL(imageUrl); imageUrl = src;
  $('result').src = imageUrl; $('result').hidden = false; $('placeholder').hidden = true; $('open-image').href = imageUrl; $('save').hidden = false; $('status').textContent = 'Your wallpaper is ready. Save it before leaving this page.';
 } catch (e) { const code = e?.code || e?.error || e?.errorCode || ''; $('status').textContent = code === 'insufficient_funds' ? 'Your Puter allowance is exhausted. Check your Puter account before retrying.' : code === 'popup_blocked' ? 'Sign-in popup blocked. Try opening this app in Safari and allow popups.' : 'Puter could not generate an image. Check your connection, sign-in and available allowance, then try again.'; } finally { clearTimeout(noticeTimer); $('generate').disabled = false; }
});