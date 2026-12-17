import { useEffect, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useStore } from '../lib/store'
import { useI18n } from '../lib/i18n'

// Rechtstexte. Die deutsche Fassung ist verbindlich, die englische eine Übersetzung.
const OWNER = {
  name: 'Finn Martin',
  street: 'Blumenstraße 33',
  city: '92245 Kümmersbruck',
  country: 'Deutschland',
  countryEn: 'Germany',
  email: 'finn.martin@freenet.de',
}
const UPDATED = { de: 'Dezember 2026', en: 'December 2026' }

const H2 = ({ id, children }: { id: string; children: ReactNode }) => (
  <h2 id={id} className="mt-12 mb-4 scroll-mt-24 font-display text-4xl leading-none font-black text-chalk">{children}</h2>
)
const H3 = ({ children }: { children: ReactNode }) => <h3 className="mt-6 mb-2 text-lg font-bold text-chalk">{children}</h3>
const A = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="underline">{children}</a>
)
const Address = ({ en }: { en?: boolean }) => (
  <p>{OWNER.name}<br />{OWNER.street}<br />{OWNER.city}<br />{en ? OWNER.countryEn : OWNER.country}</p>
)
const Mail = () => <a className="underline" href={`mailto:${OWNER.email}`}>{OWNER.email}</a>

function ImprintDe() {
  return (<>
    <H2 id="impressum">Impressum</H2>
    <H3>Angaben gemäß § 5 DDG</H3>
    <Address />
    <H3>Kontakt</H3>
    <p>E-Mail: <Mail /></p>
    <H3>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</H3>
    <Address />
    <H3>Hinweis</H3>
    <p>Game On! ist ein privates, kostenloses Fanprojekt ohne Gewinnabsicht. Es gibt keine Einsätze und keine Gewinne. Das Projekt steht in keiner Verbindung zur Professional Darts Corporation (PDC) oder zu den Spielern.</p>
    <p>Der Quellcode steht unter der <A href="https://github.com/RTNasenbaer/game-on/blob/main/LICENSE">MIT-Lizenz</A>.</p>
  </>)
}

function ImprintEn() {
  return (<>
    <H2 id="impressum">Legal notice</H2>
    <H3>Information according to § 5 DDG (German Digital Services Act)</H3>
    <Address en />
    <H3>Contact</H3>
    <p>Email: <Mail /></p>
    <H3>Responsible for content according to § 18 (2) MStV</H3>
    <Address en />
    <H3>Note</H3>
    <p>Game On! is a private, free fan project with no commercial intent. There are no stakes and no prizes. The project is not affiliated with the Professional Darts Corporation (PDC) or the players.</p>
    <p>The source code is licensed under the <A href="https://github.com/RTNasenbaer/game-on/blob/main/LICENSE">MIT License</A>.</p>
  </>)
}

function PrivacyDe() {
  return (<>
    <H2 id="datenschutz">Datenschutzerklärung</H2>
    <p>Stand: {UPDATED.de}</p>

    <H3>1. Verantwortlicher</H3>
    <Address />
    <p>E-Mail: <Mail /></p>

    <H3>2. Das Wichtigste in Kürze</H3>
    <p>Game On! ist ein kostenloses Tippspiel unter Freunden. Es gibt keine Werbung, kein Tracking, keine Analyse-Werkzeuge und keine Cookies. Verarbeitet wird nur, was für das Tippspiel nötig ist.</p>

    <H3>3. Aufruf der Website</H3>
    <p>Die Website wird über GitHub Pages ausgeliefert (GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA). Beim Aufruf verarbeitet GitHub technisch notwendige Daten wie IP-Adresse, Zeitpunkt, aufgerufene Seite und Browserkennung, um die Seite auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage ist unser berechtigtes Interesse an einer sicheren und funktionierenden Website (Art. 6 Abs. 1 lit. f DSGVO). GitHub ist unter dem EU-US Data Privacy Framework zertifiziert, das ein angemessenes Datenschutzniveau für die Übermittlung in die USA sicherstellt. Mehr dazu in der <A href="https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement">Datenschutzerklärung von GitHub</A>.</p>

    <H3>4. Konto und Tippspiel</H3>
    <p>Für das Tippspiel brauchst du ein Konto. Dabei verarbeiten wir:</p>
    <ul className="list-disc space-y-1 pl-5">
      <li>E-Mail-Adresse (dient nur zur Anmeldung, es werden keine E-Mails verschickt)</li>
      <li>Passwort (nur als verschlüsselter Hash gespeichert)</li>
      <li>Anzeigename</li>
      <li>deine Tipps, deinen Tipp-Baum und deine Gruppen</li>
      <li>technische Daten der Anmeldung (Zeitpunkt, IP-Adresse) zur Absicherung des Kontos</li>
    </ul>
    <p>Rechtsgrundlage ist die Bereitstellung des Tippspiels, das du durch die Registrierung nutzt (Art. 6 Abs. 1 lit. b DSGVO).</p>
    <p><b className="text-chalk">Wer sieht was:</b> Deinen Anzeigenamen und deine Punkte sehen andere angemeldete Mitspieler in der Rangliste. Deine Tipps sind für andere erst sichtbar, wenn das jeweilige Spiel begonnen hat. Deine E-Mail-Adresse sieht niemand außer dir.</p>
    <p><b className="text-chalk">Speicherort:</b> Die Daten liegen bei Supabase, Inc. als Auftragsverarbeiter (Art. 28 DSGVO) auf Servern in Frankfurt am Main (Deutschland). Mehr dazu in der <A href="https://supabase.com/privacy">Datenschutzerklärung von Supabase</A>.</p>
    <p><b className="text-chalk">Speicherdauer:</b> Deine Daten bleiben gespeichert, bis du dein Konto löschst. Das geht jederzeit selbst unter „Konto“ und entfernt alle Tipps, deinen Tipp-Baum und die Gruppen, die du gegründet hast. Wird das Tippspiel eingestellt, werden alle Daten gelöscht.</p>

    <H3>5. Speicherung im Browser</H3>
    <p>Wir setzen keine Cookies. Im lokalen Speicher deines Browsers bzw. der App werden nur abgelegt: deine Anmeldung (damit du angemeldet bleibst), die gewählte Sprache, ob du den App-Hinweis ausgeblendet hast, ein offener Einladungslink sowie welche Neuigkeiten, Tour-Schritte und Tipps du schon gesehen hast (damit sie nicht ständig wiederkommen). Diese Speicherung ist für die von dir gewünschten Funktionen unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).</p>

    <H3>6. Spielerfotos und Turnierdaten</H3>
    <p>Turnierdaten stammen aus der Wikipedia, Spielerfotos aus Wikimedia Commons. Die Fotos sind auf unserem eigenen Speicher bei Supabase abgelegt. Beim Aufruf der Seite baut dein Gerät daher keine Verbindung zu Wikimedia auf. Erst wenn du einen Quellenlink anklickst, verlässt du Game On!.</p>

    <H3>7. Android-App</H3>
    <p>Die Android-App zeigt dieselbe Website an. Sie erhebt keine zusätzlichen Daten und enthält kein Tracking. Beim Teilen eines PDFs wird die Datei an die App übergeben, die du im Teilen-Menü auswählst.</p>

    <H3>8. Deine Rechte</H3>
    <p>Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Schreib dafür einfach eine E-Mail an <Mail />. Anzeigenamen ändern und Konto löschen kannst du auch selbst unter „Konto“.</p>
    <p>Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel beim Bayerischen Landesamt für Datenschutzaufsicht, Promenade 18, 91522 Ansbach, <A href="https://www.lda.bayern.de">www.lda.bayern.de</A>.</p>

    <H3>9. Keine automatisierten Entscheidungen</H3>
    <p>Es findet keine automatisierte Entscheidungsfindung oder Profilbildung statt. Punkte werden nur nach den veröffentlichten Spielregeln berechnet.</p>
  </>)
}

function PrivacyEn() {
  return (<>
    <H2 id="datenschutz">Privacy policy</H2>
    <p>Last updated: {UPDATED.en}. This is a translation, the German version is binding.</p>

    <H3>1. Controller</H3>
    <Address en />
    <p>Email: <Mail /></p>

    <H3>2. In short</H3>
    <p>Game On! is a free prediction game among friends. No ads, no tracking, no analytics, no cookies. We only process what the game needs.</p>

    <H3>3. Visiting the website</H3>
    <p>The website is served by GitHub Pages (GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA). GitHub processes technically necessary data such as IP address, time, requested page and browser identifier to deliver the site and protect it from attacks. Legal basis: our legitimate interest in a secure, working website (Art. 6(1)(f) GDPR). GitHub is certified under the EU-US Data Privacy Framework. See <A href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub's privacy statement</A>.</p>

    <H3>4. Account and game</H3>
    <p>To play you need an account. We process:</p>
    <ul className="list-disc space-y-1 pl-5">
      <li>email address (only used to log in, no emails are sent)</li>
      <li>password (stored only as an encrypted hash)</li>
      <li>display name</li>
      <li>your tips, your bracket and your groups</li>
      <li>technical login data (time, IP address) to secure your account</li>
    </ul>
    <p>Legal basis: providing the game you signed up for (Art. 6(1)(b) GDPR).</p>
    <p><b className="text-chalk">Who sees what:</b> Other logged-in players see your display name and points in the standings. Your tips become visible to others only once the match has started. Nobody but you sees your email address.</p>
    <p><b className="text-chalk">Where:</b> The data is stored by Supabase, Inc. as processor (Art. 28 GDPR) on servers in Frankfurt am Main, Germany. See <A href="https://supabase.com/privacy">Supabase's privacy policy</A>.</p>
    <p><b className="text-chalk">How long:</b> Until you delete your account, which you can do anytime under "Account". This removes all your tips, your bracket and the groups you created. If the game is shut down, all data is deleted.</p>

    <H3>5. Browser storage</H3>
    <p>We use no cookies. Your browser's or the app's local storage only holds your login session, your language, whether you hid the app note, a pending invite link, and which news, tour steps and tips you have already seen (so they don’t keep coming back). This is strictly necessary for the features you use (§ 25(2) no. 2 TDDDG).</p>

    <H3>6. Player photos and tournament data</H3>
    <p>Tournament data comes from Wikipedia, player photos from Wikimedia Commons. The photos are stored on our own Supabase storage, so your device does not connect to Wikimedia. You only leave Game On! when you click a source link.</p>

    <H3>7. Android app</H3>
    <p>The Android app shows the same website. It collects no additional data and contains no tracking. When you share a PDF, the file goes to the app you pick in the share menu.</p>

    <H3>8. Your rights</H3>
    <p>You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction (Art. 18), data portability (Art. 20) and to object to processing based on legitimate interests (Art. 21). Just email <Mail />. You can change your display name and delete your account yourself under "Account".</p>
    <p>You may also lodge a complaint with a supervisory authority, e.g. the Bavarian Data Protection Authority (BayLDA), Promenade 18, 91522 Ansbach, Germany, <A href="https://www.lda.bayern.de">www.lda.bayern.de</A>.</p>

    <H3>9. No automated decisions</H3>
    <p>There is no automated decision-making or profiling. Points are calculated only by the published rules.</p>
  </>)
}

function Credits() {
  const { players } = useStore()
  const { lang } = useI18n()
  const en = lang === 'en'
  const list = [...players.values()].filter((p) => p.photo_url).sort((a, b) => a.name.localeCompare(b.name))
  return (<>
    <H2 id="bildnachweise">{en ? 'Image credits' : 'Bildnachweise'}</H2>
    <p>{en
      ? 'Player photos come from Wikimedia Commons and are used under the licenses shown. They are cropped to a circle for display. Tournament data: Wikipedia, '
      : 'Die Spielerfotos stammen aus Wikimedia Commons und werden unter den angegebenen Lizenzen genutzt. Für die Anzeige werden sie rund zugeschnitten. Turnierdaten: Wikipedia, '}
      <A href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</A>.
      {en ? ' Flags: ' : ' Flaggen: '}<A href="https://github.com/lipis/flag-icons">flag-icons</A> (MIT).
    </p>
    <ul className="mt-4 grid gap-x-8 gap-y-1.5 text-sm md:grid-cols-2">
      {list.map((p) => (
        <li key={p.id}>
          <span className="text-chalk">{p.name}</span>{': '}
          {p.photo_page ? <A href={p.photo_page}>{p.photo_author || (en ? 'unknown' : 'unbekannt')}</A> : p.photo_author}
          {p.photo_license && <>{', '}{p.photo_license_url ? <A href={p.photo_license_url}>{p.photo_license}</A> : p.photo_license}</>}
        </li>
      ))}
    </ul>
  </>)
}

export default function Legal() {
  const { lang } = useI18n()
  const { search } = useLocation()
  const en = lang === 'en'
  useEffect(() => {
    const id = new URLSearchParams(search).get('s')
    if (id) document.getElementById(id)?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [search])
  return (
    <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-wire [&_h2:first-child]:mt-0">
      {en ? <ImprintEn /> : <ImprintDe />}
      {en ? <PrivacyEn /> : <PrivacyDe />}
      <Credits />
    </div>
  )
}

export function LegalLinks({ className = '' }: { className?: string }) {
  const { lang } = useI18n()
  const en = lang === 'en'
  const link = 'underline-offset-2 hover:underline'
  return (
    <nav className={`flex flex-wrap gap-x-4 gap-y-1 text-xs text-wire/80 ${className}`} aria-label={en ? 'Legal' : 'Rechtliches'}>
      <Link className={`${link} font-semibold text-chalk`} to="/hilfe">{en ? 'Help & news' : 'Hilfe & Neuigkeiten'}</Link>
      <Link className={link} to="/rechtliches?s=impressum">{en ? 'Legal notice' : 'Impressum'}</Link>
      <Link className={link} to="/rechtliches?s=datenschutz">{en ? 'Privacy' : 'Datenschutz'}</Link>
      <Link className={link} to="/rechtliches?s=bildnachweise">{en ? 'Image credits' : 'Bildnachweise'}</Link>
      <a className={link} href="https://github.com/RTNasenbaer/game-on" target="_blank" rel="noreferrer">GitHub</a>
    </nav>
  )
}
