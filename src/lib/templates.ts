import { SOURCE_NAME, type DayPair, type Photo } from './db';
import { longDate } from './day';

// Emails in the site's streetwear look: off-white ground, black ink, 3px black rules,
// orange accent used only as a background behind black text (as on the site).
// Email apps can't load the site's fonts, so Anton falls back to Impact / condensed
// system faces and Space Mono to the system monospace. Table layout + inline styles
// only, because that's what email clients render reliably.

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const C = {
  ground: '#f3f1ec',
  ink: '#111111',
  muted: '#55524c',
  ph: '#dad6cd',
  accent: '#ff5a1f',
};
const DISPLAY = "Anton, Impact, 'Arial Narrow Bold', 'Helvetica Neue', Arial, sans-serif";
const MONO = "'Space Mono', ui-monospace, Menlo, Consolas, 'Courier New', monospace";

interface Links {
  siteUrl: string;
  unsubscribeUrl: string;
  postalAddress: string;
}

const UNSPLASH = 'https://unsplash.com/?utm_source=kittensandbongs&utm_medium=referral';

function footerHtml({ siteUrl, unsubscribeUrl, postalAddress }: Links) {
  return `
  <tr><td style="padding:28px 0 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:3px solid ${C.ink}">
      <tr><td style="padding:16px 4px 0;font:400 22px/1 ${DISPLAY};text-transform:uppercase;color:${C.ink}">Kittens &amp; Bongs</td></tr>
      <tr><td style="padding:10px 4px 0;font:12px/1.6 ${MONO};color:${C.muted}">
        You're getting this because you signed up at <a href="${esc(siteUrl)}" style="color:${C.ink}">kittensandbongs.com</a>.
        For adults 21+. Humor only, nothing for sale.<br>
        Photos from <a href="${UNSPLASH}" style="color:${C.ink}">Unsplash</a>.<br>
        <a href="${esc(unsubscribeUrl)}" style="color:${C.ink};font-weight:700">Unsubscribe</a>
        ${postalAddress ? `<br>${esc(postalAddress)}` : ''}
      </td></tr>
    </table>
  </td></tr>`;
}

function footerText({ siteUrl, unsubscribeUrl, postalAddress }: Links) {
  return [
    '',
    '--',
    `You're getting this because you signed up at ${siteUrl}. For adults 21+.`,
    'Photos from Unsplash (https://unsplash.com).',
    `Unsubscribe: ${unsubscribeUrl}`,
    postalAddress,
  ]
    .filter((l) => l !== undefined)
    .join('\n');
}

/** Black ticker strip across the top, like the site. */
const ticker = `
  <tr><td style="background:${C.ink};padding:9px 12px;font:700 11px/1 ${MONO};letter-spacing:.14em;text-transform:uppercase;color:${C.ground};text-align:center">
    One kitten / One bong / Every day / 21+ only
  </td></tr>`;

/** Label sticker: black for the kitten, orange with a black border for the bong. */
function tag(label: string, kind: 'cat' | 'bong') {
  const style =
    kind === 'cat'
      ? `background:${C.ink};color:${C.ground};border:2px solid ${C.ink}`
      : `background:${C.accent};color:${C.ink};border:2px solid ${C.ink}`;
  return `<span style="display:inline-block;${style};padding:4px 12px;font:400 20px/1.1 ${DISPLAY};letter-spacing:.05em;text-transform:uppercase">${label}</span>`;
}

function photoBlock(p: Photo) {
  return `
  <tr><td style="padding:0 0 10px">${tag(p.kind === 'cat' ? 'Kitten' : 'Bong', p.kind)}</td></tr>
  <tr><td style="border:3px solid ${C.ink};background:${esc(p.avg_color ?? C.ph)};line-height:0">
    <a href="${esc(p.page_url)}"><img src="${esc(p.src_large)}" alt="${esc(p.alt)}" width="594" style="display:block;width:100%;max-width:594px;height:auto;border:0"></a>
  </td></tr>
  <tr><td style="padding:8px 2px 0;font:11px/1.4 ${MONO};color:${C.muted}">
    Photo: <a href="${esc(p.photographer_url)}" style="color:${C.ink}">${esc(p.photographer)}</a> on <a href="${esc(p.page_url)}" style="color:${C.ink}">${SOURCE_NAME[p.source]}</a>
  </td></tr>`;
}

/** The orange "&" sticker between the two photos. */
const and = `
  <tr><td align="center" style="padding:18px 0">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td width="64" height="64" align="center" valign="middle" style="width:64px;height:64px;background:${C.accent};border:3px solid ${C.ink};border-radius:50%;font:400 38px/1 ${DISPLAY};color:${C.ink}">&amp;</td>
    </tr></table>
  </td></tr>`;

function button(href: string, label: string) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="background:${C.ink};border:3px solid ${C.ink}">
        <a href="${esc(href)}" style="display:inline-block;padding:14px 24px;font:400 22px/1 ${DISPLAY};letter-spacing:.04em;text-transform:uppercase;color:${C.ground};text-decoration:none">${label}</a>
      </td>
    </tr></table>`;
}

function shell(inner: string, preheader: string) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"></head>
<body style="margin:0;background:${C.ground}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.ground}">
${ticker}
<tr><td align="center" style="padding:28px 12px 32px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%">
${inner}
</table></td></tr></table></body></html>`;
}

/** Big condensed headline with the date (or a line) under it. */
function head(title: string, kicker: string) {
  return `
  <tr><td style="padding:0 0 4px;font:400 54px/.95 ${DISPLAY};text-transform:uppercase;color:${C.ink}">${title}</td></tr>
  <tr><td style="padding:0 0 22px;font:700 12px/1.5 ${MONO};letter-spacing:.12em;text-transform:uppercase;color:${C.ink}">${kicker}</td></tr>`;
}

export function dailyEmail(pair: DayPair, links: Links) {
  const date = longDate(pair.day);
  const html = shell(
    `
  ${head('Today’s drop', esc(date))}
  ${photoBlock(pair.cat)}
  ${and}
  ${photoBlock(pair.bong)}
  <tr><td style="padding:28px 0 0">${button(links.siteUrl, 'See it on the site')}</td></tr>
  ${footerHtml(links)}`,
    `Today’s kitten and bong · ${date}`,
  );
  const text = [
    `KITTENS & BONGS — ${date}`,
    '',
    `Today's kitten: ${pair.cat.src_large}`,
    `  Photo by ${pair.cat.photographer} on ${SOURCE_NAME[pair.cat.source]}`,
    '',
    `Today's bong: ${pair.bong.src_large}`,
    `  Photo by ${pair.bong.photographer} on ${SOURCE_NAME[pair.bong.source]}`,
    '',
    `See it on the site: ${links.siteUrl}`,
    footerText(links),
  ].join('\n');
  return { subject: `Kittens & Bongs · ${date}`, html, text };
}

export function confirmEmail(confirmUrl: string, links: Links) {
  const html = shell(
    `
  ${head('One click<br>and you’re in', 'Confirm your email')}
  <tr><td style="padding:0 0 22px;font:15px/1.6 ${MONO};color:${C.ink}">
    Confirm your email to get one kitten and one bong every morning.
  </td></tr>
  <tr><td style="padding:0 0 22px">${button(confirmUrl, 'Confirm subscription')}</td></tr>
  <tr><td style="font:12px/1.6 ${MONO};color:${C.muted}">
    Didn't sign up? Ignore this email and nothing happens.
  </td></tr>
  ${footerHtml(links)}`,
    'Confirm your email to get the daily kitten and bong.',
  );
  const text = [
    'Confirm your email to get one kitten and one bong every morning:',
    confirmUrl,
    '',
    "Didn't sign up? Ignore this email and nothing happens.",
    footerText(links),
  ].join('\n');
  return { subject: 'Confirm your Kittens & Bongs subscription', html, text };
}
