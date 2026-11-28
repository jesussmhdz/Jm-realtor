# Lead alerts: email + WhatsApp

The website is a static GitHub Pages site, so it cannot send WhatsApp by itself without exposing a secret. This folder is a small Google Apps Script relay: the form posts the lead here, and the script texts Jesús on WhatsApp.

## What already works on the site

- Every enquiry form emails **jesus@jm-realtor.com** through EmailJS (service `service_23h1tzg`, template `template_lead_register`).
- After a successful submit, the visitor can optionally open WhatsApp with a prefilled message. That message is only sent if they tap Send. It is not an automatic alert.

## Recommended setup (free)

Keep EmailJS for email. Use **CallMeBot** (personal WhatsApp) behind this **Google Apps Script** relay, so the CallMeBot API key never appears in the public website code.

Alternatively, the same website placeholder (`LEAD_NOTIFY_WEBHOOK_URL` in `js/site.js`) can point at a Make.com or n8n webhook that calls CallMeBot. The site code does not change.

## What Jesús needs to do

### 1. Activate CallMeBot on his WhatsApp (+971 52 625 9218)

1. Open the official instructions and use the **current** bot number listed there (it can change): https://www.callmebot.com/blog/free-api-whatsapp-messages/
2. Save that bot number as a contact.
3. From his own WhatsApp, send this exact message: `I allow callmebot to send me messages`
4. Wait for the reply that contains `Your APIKEY is …`. If nothing arrives in two minutes, wait 24 hours and try once more. To recover a lost key, send `Recover APIKey` to the bot.
5. Keep the key private. Do not put it in the website or in a public GitHub file.

CallMeBot is free for personal use. It can only message the number that activated it. It is a third-party service, so it can be slower or briefly down; email remains the reliable copy.

### 2. Deploy this relay in Google Apps Script

1. Go to https://script.google.com and sign in (any Google account Jesús uses is fine).
2. New project, name it `JM Realtor lead relay`.
3. Paste `Code.gs` from this folder into the editor.
4. Replace `PASTE_CALLMEBOT_APIKEY_HERE` with the API key from step 1. Do not commit that change to GitHub.
5. Deploy → New deployment → type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone** (required, because the website has no Google login)
6. Authorize the script when asked.
7. Copy the Web app URL (it looks like `https://script.google.com/macros/s/…/exec`).

Optional: set `SEND_EMAIL = true` in `Code.gs` if you also want a backup email from Gmail. Leave it `false` if EmailJS is enough, to avoid two emails per lead.

### 3. Give the Web app URL to the site

Paste that URL into `LEAD_NOTIFY_WEBHOOK_URL` in `js/site.js`, then publish the site (this needs Jesús's approval in chat). Until that URL is filled in, forms keep working exactly as today: email via EmailJS, plus the optional “Continue on WhatsApp” button.

### 4. Test once

After the URL is on the live site, submit the form with Jesús's own details (or a clearly marked test). He should get the EmailJS email and a WhatsApp message from the CallMeBot number. Then delete or ignore that test lead.

## Español — pasos para Jesús

1. En su WhatsApp (+971 52 625 9218), agregue el número actual del bot que aparece en https://www.callmebot.com/blog/free-api-whatsapp-messages/ y envíele exactamente: `I allow callmebot to send me messages`. El bot responde con una API key. Guárdela en privado.
2. En https://script.google.com cree un proyecto, pegue `Code.gs`, ponga la API key en `CALLMEBOT_APIKEY` (solo ahí, no en GitHub) y despliéguelo como **aplicación web** (Ejecutar como: yo; Quién tiene acceso: cualquiera).
3. Envíe la URL de esa aplicación web (`https://script.google.com/macros/s/…/exec`) para pegarla en el sitio y publicar el cambio.
4. Haga una prueba enviando el formulario una vez y confirme que le llega el correo y el WhatsApp.

Hasta que esa URL esté en el sitio, el formulario sigue enviando el lead solo por correo (EmailJS) a jesus@jm-realtor.com.
