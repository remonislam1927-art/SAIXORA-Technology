(() => {
  "use strict";

  if (document.getElementById("sx-chat-root")) return;

  const IN_SUBPAGE = /\/pages\//i.test(window.location.pathname);
  const ASSET_BASE = IN_SUBPAGE ? "../assets/" : "assets/";

  const CONTACT_PHONE = "+91-7001644186";
  const CONTACT_EMAIL = "saixoratechnology@gmail.com";
  const SHIELD_URL    = "https://remonislam1927-art.github.io/saixora-shield-downloads/";
  const EDUPULSE_URL  = "https://saixora-edupulse.web.app/";

  const CONTACT_BLOCK = `
    <div class="sx-contact-box">
      <span><strong>Call / WhatsApp:</strong> <a href="tel:+917001644186">${CONTACT_PHONE}</a> &bull; <a href="https://wa.me/917001644186?text=Hello%20SAIXORA%20Technology%2C%20I%20would%20like%20to%20know%20more." target="_blank" rel="noopener noreferrer">WhatsApp &nearr;</a></span>
      <span><strong>Email:</strong> <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></span>
      <span><strong>Official Portal:</strong> <a href="${SHIELD_URL}" target="_blank" rel="noopener noreferrer">SAIXORA Shield Downloads &nearr;</a></span>
    </div>
  `;

  // =========================================================================
  // 1. FULL SAIXORA KNOWLEDGE BASE
  // =========================================================================
  const KNOWLEDGE_BASE = [
    {
      id: "free_trial",
      phrases: ["free trial", "i want free trial", "7 day trial", "7-day trial", "book demo", "live demo", "try shield", "start trial", "demo chahiye", "trial kaise"],
      keywords: ["trial", "free", "demo", "test", "onboard", "activate", "try", "booking", "start"],
      weight: 1.25,
      answer: () =>
        `<strong>7-Day Free Trial &amp; Next-Day Setup</strong><br/>We offer a <strong>7-day free trial</strong> with next-day complete onboarding support for qualified schools, institutes, and organizations.<br/><br/>To activate your trial or book a live demo, please share your organization name, PC/smart-board count, and approximate staff/admin count with our team:` +
        CONTACT_BLOCK
    },
    {
      id: "what_is_shield",
      phrases: ["what is saixora shield", "about saixora shield", "saixora shield kya hai", "saixora shield ki", "explain saixora shield", "tell me about shield"],
      keywords: ["shield", "product", "flagship", "kiosk", "ecosystem", "what", "overview", "monitor", "classroom", "governance"],
      weight: 1.2,
      answer: () =>
        `<strong>SAIXORA Shield</strong> is our flagship SaaS platform for authorized institutional and family device management across <strong>Windows PCs and Android devices</strong> &mdash; with <strong>zero extra hardware</strong> required.` +
        `<ul>` +
        `<li><strong>3 Connected Apps:</strong> <em>Device Shield</em> (locks PCs/smart boards/tablets), <em>Staff Shield</em> (teacher period unlock), and <em>Admin Shield</em> (principal/IT command hub).</li>` +
        `<li><strong>Core Controls:</strong> 1-tap remote lock/unlock, scheduled class timetables, real-time live screen view, screen recording, Push-to-Talk (PTT) &amp; TTS broadcasts, remote app blocking, Master PIN anti-uninstall, and instant tamper alerts.</li>` +
        `<li><strong>Offline-Safe:</strong> Local session timers re-lock devices automatically even if Wi-Fi drops.</li>` +
        `</ul>` +
        `Explore official releases at <a href="${SHIELD_URL}" target="_blank" rel="noopener noreferrer">SAIXORA Shield Portal &nearr;</a>.`
    },
    {
      id: "company_vision",
      phrases: ["saixora technology vision", "what is saixora vision", "company vision", "mission", "you think i built", "about saixora technology", "what is saixora technology", "origin story"],
      keywords: ["vision", "mission", "pillars", "motto", "tagline", "company", "parent", "saixora", "india", "story", "goal", "about"],
      weight: 1.2,
      answer: () =>
        `<strong>SAIXORA Technology &mdash; "You Think, I Built."</strong><br/>` +
        `Founded by <strong>Md Remon Islam</strong> in <strong>Jangipur, West Bengal, India</strong>, SAIXORA Technology builds fast, lean, dependable software ecosystems with zero unnecessary bloat.` +
        `<ul>` +
        `<li><strong>Core Pillars:</strong> Smart &bull; Artificial Intelligence &bull; Optimization &bull; Research &bull; Automation.</li>` +
        `<li><strong>Our Vision:</strong> Solve real-world everyday problems across classrooms, homes, and workspaces while growing practical, affordable homegrown technology and opportunities across India.</li>` +
        `<li><strong>What We Build:</strong> Flagship SaaS (<strong>SAIXORA Shield</strong>), education platforms (<strong>SAIXORA EduPulse</strong>), cross-platform desktop/mobile/PWA software, OEM integrations, and custom engineering.</li>` +
        `</ul>`
    },
    {
      id: "pricing",
      phrases: ["how much", "what is the price", "pricing", "cost", "rupees", "kitna paisa", "price kitna", "koto taka", "gst", "annual plan", "monthly plan", "subscription", "tier quote", "bulk discount"],
      keywords: ["price", "pricing", "cost", "plan", "plans", "fee", "fees", "gst", "billing", "annual", "monthly", "quote", "discount", "rupee", "inr", "1583", "budget"],
      weight: 1.25,
      answer: () =>
        `<strong>SAIXORA Shield Pricing &amp; Licensing</strong>` +
        `<ul>` +
        `<li><strong>Starting Plan:</strong> Plans start at <strong>\u20B91,583/month</strong> (billed annually; exclusive of applicable 18% GST if invoiced under GST).</li>` +
        `<li><strong>Scalable Tiers:</strong> 7 flexible institutional tiers &mdash; from small setups (~12 total accounts) up to large campuses with 150+ PCs, multiple Admins, and 180+ Staff (plus custom wing-splitting for multi-campus groups).</li>` +
        `<li><strong>Free Trial:</strong> 7-day free trial with next-day setup available before committing.</li>` +
        `</ul>` +
        `For an exact tier quote tailored to your PC, Admin, and Staff counts, please contact our team:` +
        CONTACT_BLOCK
    },
    {
      id: "three_apps_versions",
      phrases: ["three apps", "3 apps", "device shield", "staff shield", "admin shield", "difference between", "latest version", "current release", "download link", "apk size"],
      keywords: ["device", "staff", "admin", "version", "release", "download", "apk", "installer", "size", "apps", "windows", "android", "difference"],
      weight: 1.15,
      answer: () =>
        `<strong>SAIXORA Shield &mdash; Three Connected Apps &amp; Verified Releases</strong>` +
        `<ul>` +
        `<li><strong>Device Shield</strong> (Windows <code>v2.0.8</code> ~81.6 MiB &bull; Android <code>v2.0.12</code> ~24.2 MiB): Installed on the classroom PC, smart board, kiosk, or Android device to enforce startup lock, offline expiry, live streaming, and anti-uninstall protection.</li>` +
        `<li><strong>Staff Shield</strong> (Android <code>v2.0.7</code> ~23.8 MiB &bull; iOS coming soon): Used by teachers/staff to unlock assigned devices by class, subject, and period in one tap.</li>` +
        `<li><strong>Admin Shield</strong> (Android <code>v2.0.11</code> ~26.0 MiB &bull; iOS coming soon): Master command hub for Principals/IT Admins/parents for remote lock, live screen view, H.264 recording, PTT/TTS, app blocking, Master PIN, alerts, and logs.</li>` +
        `</ul>` +
        `Official downloads: <a href="${SHIELD_URL}" target="_blank" rel="noopener noreferrer">SAIXORA Shield Downloads &nearr;</a>`
    },
    {
      id: "ios_support",
      phrases: ["ios app", "iphone app", "available on ios", "apple phone", "ipad", "app store"],
      keywords: ["ios", "iphone", "ipad", "apple", "macos", "safari"],
      weight: 1.3,
      answer: () =>
        `<strong>iOS Availability</strong><br/>` +
        `iOS editions of <strong>Admin Shield</strong> and <strong>Staff Shield</strong> are currently <strong>coming soon</strong> (not yet released). Today, campus admins and staff use Android phones, while <strong>Device Shield</strong> runs on Windows PCs and Android devices/smart boards.<br/><br/>` +
        `<em>Note:</em> Our education web app <strong>SAIXORA EduPulse</strong> already works on iOS Safari and macOS directly with no app store required (<a href="${EDUPULSE_URL}" target="_blank" rel="noopener noreferrer">saixora-edupulse.web.app &nearr;</a>).`
    },
    {
      id: "spying_safety",
      phrases: ["spying", "spy on", "hack", "track someone", "secretly monitor", "girlfriend", "boyfriend", "without knowing", "hidden spy"],
      keywords: ["spy", "spying", "hack", "hacking", "stalk", "secret", "stealth", "unauthorized", "illegal"],
      weight: 1.5,
      answer: () =>
        `<strong>Authorized Device Governance Only</strong><br/>` +
        `No &mdash; <strong>SAIXORA Shield is strictly not spying or hacking software.</strong> It is designed solely for authorized institutional management (schools, colleges, labs, smart boards, office kiosks) and authorized personal/family device supervision (home study PCs and family devices).<br/><br/>` +
        `Organizations and parents must only deploy it on hardware they own or are authorized to manage, with transparent notice to users.`
    },
    {
      id: "edupulse",
      phrases: ["edupulse", "saixora edupulse", "attendance app", "student portfolio", "face attendance", "report card", "homework"],
      keywords: ["edupulse", "attendance", "portfolio", "student", "teacher", "parent", "grades", "report", "pwa", "kiosk", "walk-in"],
      weight: 1.25,
      answer: () =>
        `<strong>SAIXORA EduPulse (Education PWA)</strong><br/>` +
        `A multi-tenant student portfolio and hybrid attendance Progressive Web App for schools, teachers, and parents.` +
        `<ul>` +
        `<li><strong>Isolated Campus Network:</strong> Unique School Code, Principal dashboard, and CSV/JSON backups.</li>` +
        `<li><strong>Hybrid Attendance:</strong> Optional doorway face-attendance kiosk (stores only a 128-point math signature &mdash; no saved photos) or Manual Register mode.</li>` +
        `<li><strong>Live Analytics:</strong> Teacher grade/homework/behavior logs, 0&ndash;100 student score charts, printable report cards, and private feedback to Principal.</li>` +
        `<li><strong>Pricing &amp; Platforms:</strong> Core features are <strong>free for schools</strong> (optional monthly ad-free plans available). Installs directly from Chrome, Edge, or Safari on Android, iOS, Windows, and macOS.</li>` +
        `</ul>` +
        `Open directly: <a href="${EDUPULSE_URL}" target="_blank" rel="noopener noreferrer">saixora-edupulse.web.app &nearr;</a>`
    },
    {
      id: "live_view_recording",
      phrases: ["live screen", "watch screen", "screen recording", "record proof", "webrtc", "remote view"],
      keywords: ["live", "screen", "view", "watch", "record", "recording", "video", "h264", "mp4", "proof", "evidence", "stream"],
      weight: 1.15,
      answer: () =>
        `<strong>Real-Time Live Screen View &amp; Evidence Recording</strong><br/>` +
        `From <strong>Admin Shield</strong>, authorized admins can inspect any active managed screen remotely via a low-latency live streaming path (performance depends on local device and network conditions) and capture on-demand <strong>H.264 video recordings</strong> as proof when needed.<br/><br/>` +
        `Live frames are relayed transiently in server memory and are <strong>not permanently stored</strong> in the cloud unless an Admin explicitly saves a recording.`
    },
    {
      id: "ptt_tts",
      phrases: ["push to talk", "ptt", "voice broadcast", "tts", "text to speech", "announcement", "speak to classroom"],
      keywords: ["ptt", "tts", "voice", "speak", "audio", "broadcast", "announcement", "mic", "speaker", "talk"],
      weight: 1.2,
      answer: () =>
        `<strong>Push-to-Talk (PTT) &amp; Text-to-Speech (TTS) Broadcasts</strong><br/>` +
        `Admins can hold to speak directly from <strong>Admin Shield</strong> or type a quick <strong>TTS announcement</strong> &mdash; audio plays straight through the connected classroom PC or smart-board speakers without walking room to room. Live PTT audio streams transiently in memory and is not permanently stored.`
    },
    {
      id: "offline_workflow",
      phrases: ["without internet", "no internet", "wifi drops", "offline", "daily workflow", "how does it work", "timetable", "auto lock"],
      keywords: ["offline", "internet", "wifi", "disconnect", "workflow", "schedule", "timetable", "period", "expire", "boot", "startup"],
      weight: 1.15,
      answer: () =>
        `<strong>Daily Workflow &amp; Offline-Safe Expiry</strong>` +
        `<ul>` +
        `<li><strong>1. Startup Lock:</strong> Device Shield locks the PC/smart board automatically at boot.</li>` +
        `<li><strong>2. Authorized Unlock:</strong> Teachers (Staff Shield) or Admins (Admin Shield) pick the device, class, subject, and period to unlock in one tap.</li>` +
        `<li><strong>3. Active Oversight:</strong> Live screen view, PTT/TTS announcements, app blocking, and tamper alerts run centrally.</li>` +
        `<li><strong>4. Offline-Safe Re-Lock:</strong> Once started, the session clock runs locally on Device Shield &mdash; so the device still re-locks automatically when time expires even if classroom Wi-Fi disconnects.</li>` +
        `</ul>`
    },
    {
      id: "anti_uninstall_security",
      phrases: ["can students uninstall", "bypass lock", "master pin", "tamper alert", "block apps", "block youtube", "block games", "windows best practice"],
      keywords: ["uninstall", "bypass", "pin", "master", "tamper", "alert", "alerts", "block", "youtube", "games", "student", "windows", "task"],
      weight: 1.15,
      answer: () =>
        `<strong>Anti-Uninstall, App Blocking &amp; Tamper Protection</strong>` +
        `<ul>` +
        `<li><strong>Master PIN Guard:</strong> Device Shield cannot be uninstalled without the secret Master PIN stored exclusively inside Admin Shield.</li>` +
        `<li><strong>Remote App Blocking &amp; Alerts:</strong> Admins can inspect installed apps, block games/YouTube/unauthorized apps remotely, and receive instant tamper alerts on unauthorized touch or exit attempts.</li>` +
        `<li><strong>Strongest Lab Setup:</strong> On Windows labs, pair Device Shield with a <strong>Standard (non-Administrator)</strong> Windows Student account, restrict Task Manager/CMD/PowerShell/RegEdit on the student profile, password-protect BIOS/UEFI, and set Sleep to Never while plugged in.</li>` +
        `</ul>`
    },
    {
      id: "privacy_data_virustotal",
      phrases: ["where is data stored", "data privacy", "virustotal", "virus free", "is it safe", "play protect", "sideload", "mumbai", "cloud"],
      keywords: ["privacy", "security", "safe", "virus", "virustotal", "malware", "protect", "sideload", "data", "server", "mumbai", "cloud", "isolation", "tenant"],
      weight: 1.15,
      answer: () =>
        `<strong>Security, Privacy &amp; Verified Installers</strong>` +
        `<ul>` +
        `<li><strong>Indian Cloud Residency:</strong> Configuration and session metadata are hosted in <strong>Mumbai, India (asia-south1)</strong> on Google Cloud &amp; Firebase with strict per-school <code>schoolCode</code> tenant isolation and HTTPS/TLS encryption.</li>` +
        `<li><strong>Verified Windows Build:</strong> Windows Device Shield v2.0.8 tested <strong>0/67 clean on VirusTotal</strong>.</li>` +
        `<li><strong>Android Direct APK Note:</strong> Because APKs are distributed directly from our official portal (<a href="${SHIELD_URL}" target="_blank" rel="noopener noreferrer">official downloads &nearr;</a>), Android or Play Protect may show a standard sideload notice for direct installs &mdash; always verify the official URL or contact us for guided USB/Quick Share setup.</li>` +
        `</ul>`
    },
    {
      id: "hardware_setup_time",
      phrases: ["extra hardware", "need hardware", "buy router", "dongle", "how fast", "setup time", "how to install", "who is it for", "home use", "parents", "children"],
      keywords: ["hardware", "dongle", "router", "install", "setup", "fast", "home", "family", "child", "children", "parents", "school", "college", "lab", "office"],
      weight: 1.1,
      answer: () =>
        `<strong>Zero Extra Hardware &amp; Fast Onboarding</strong>` +
        `<ul>` +
        `<li><strong>Uses Existing Devices:</strong> Runs directly on your existing Windows PCs, classroom smart boards, and Android devices &mdash; no extra routers or dongles required.</li>` +
        `<li><strong>Built for Both Institutions &amp; Homes:</strong> Ideal for schools, colleges, coaching institutes, computer labs, training rooms, and parents supervising home study PCs.</li>` +
        `<li><strong>Next-Day Setup:</strong> Most trial schools are fully live within 24 hours of sharing their device and staff counts.</li>` +
        `</ul>`
    },
    {
      id: "founder_contact_oem",
      phrases: ["who built", "founder", "md remon islam", "remon", "contact", "phone number", "whatsapp", "email", "oem", "custom software", "pre-install", "youtube", "instagram", "pause account"],
      keywords: ["founder", "owner", "creator", "remon", "contact", "phone", "number", "whatsapp", "email", "support", "oem", "custom", "preinstall", "youtube", "instagram", "jangipur", "pause", "renew"],
      weight: 1.15,
      answer: () =>
        `<strong>SAIXORA Technology &mdash; Founder, OEM &amp; Official Contact</strong>` +
        `<ul>` +
        `<li><strong>Founder:</strong> <strong>Md Remon Islam</strong> (Software Developer &amp; Founder, coding since Class 6), based in <strong>Jangipur, West Bengal, India</strong>.</li>` +
        `<li><strong>OEM &amp; Custom Builds:</strong> Open to Smart Board / PC OEM pre-installation, bulk institutional licensing, and custom web/desktop/mobile/AI software projects.</li>` +
        `<li><strong>Official Socials:</strong> <a href="https://www.youtube.com/@SAIXORATech" target="_blank" rel="noopener noreferrer">YouTube (@SAIXORATech) &nearr;</a> &bull; <a href="https://www.instagram.com/saixoratechnology" target="_blank" rel="noopener noreferrer">Instagram (@saixoratechnology) &nearr;</a></li>` +
        `</ul>` +
        CONTACT_BLOCK
    }
  ];

  // =========================================================================
  // 2. NATURAL RETRIEVAL ALGORITHM
  // =========================================================================
  const SYNONYMS = {
    saixroa: "saixora", saixra: "saixora", sheild: "shield", shild: "shield",
    prcing: "pricing", prise: "price", fees: "fee", charges: "price", rate: "price",
    kitna: "price", paisa: "price", taka: "price", koto: "price", dam: "price",
    iphone: "ios", ipad: "ios", apple: "ios",
    spy: "spying", hack: "spying", hacking: "spying", stalk: "spying",
    mic: "ptt", speaker: "ptt", announce: "ptt", announcement: "ptt", speak: "ptt",
    wifi: "offline", net: "offline", disconnect: "offline",
    delete: "uninstall", remove: "uninstall", hacklock: "bypass",
    vison: "vision", mision: "mission", founder: "founder", ceo: "founder",
    dowload: "download", apk: "download", link: "download",
    free: "trial", demo: "trial", trail: "trial",
    school: "school", classroom: "classroom", monitor: "screen",
    attendance: "edupulse", portfolio: "edupulse", report: "edupulse",
    safe: "privacy", virus: "virustotal", malware: "virustotal",
    call: "contact", whatsapp: "contact", mail: "contact", help: "contact"
  };

  const ESCALATION_PATTERNS = [
    /\b(nda|sla|legal contract|agreement copy|tender quote|rfp|gst tax advice|tax invoice|source code licen|buy source code|codebase)\b/i,
    /\b(reset password|forgot password|login error|cant login|can't login|bug|crash|not working|error code|account suspended|internal server|api key|database path|firestore)\b/i,
    /\b(exact price for \d+|quote for \d+|bulk discount|custom pricing|middle tier|tier [2-7])\b/i
  ];

  function detectLanguage(text) {
    if (/[\u0980-\u09FF]/.test(text) || /\b(koto|kivabe|bangla|taka|jonno|amader|bhalo)\b/i.test(text)) return "bn";
    if (/[\u0900-\u097F]/.test(text) || /\b(kya|hai|kitna|kaise|chahiye|paisa|batao|karna|hoga|nahi|mere|hamare|namaste)\b/i.test(text)) return "hi";
    return "en";
  }

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (Math.abs(a.length - b.length) > 1) return 2;
    const m = a.length, n = b.length;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const curr = [i];
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      prev = curr;
    }
    return prev[n];
  }

  function tokenize(raw) {
    const cleaned = raw.toLowerCase().replace(/[^a-z0-9\u0900-\u097F\u0980-\u09FF\s-]/g, " ");
    const rawTokens = cleaned.split(/\s+/).filter((t) => t.length >= 2);
    const expanded = new Set();
    rawTokens.forEach((tok) => {
      expanded.add(tok);
      if (SYNONYMS[tok]) expanded.add(SYNONYMS[tok]);
      if (tok.endsWith("s") && tok.length > 4) expanded.add(tok.slice(0, -1));
      if (tok.endsWith("ing") && tok.length > 5) expanded.add(tok.slice(0, -3));
    });
    return { cleaned, tokens: Array.from(expanded) };
  }

  function getGreetingReply(lang) {
    if (lang === "hi") {
      return `Namaste! Main <strong>SAIXORA Assistant</strong> hoon. Aap mujhse <strong>SAIXORA Technology</strong>, <strong>SAIXORA Shield</strong> (features, 7-day free trial, starting price \u20B91,583/mo), ya <strong>SAIXORA EduPulse</strong> ke baare mein kuch bhi pooch sakte hain.`;
    }
    if (lang === "bn") {
      return `Nomoshkar! Ami <strong>SAIXORA Assistant</strong>. Apni <strong>SAIXORA Technology</strong>, <strong>SAIXORA Shield</strong> (features, 7-day free trial, price), ba <strong>SAIXORA EduPulse</strong> niye jekono proshno korte paren.`;
    }
    return `Hello! I'm the <strong>SAIXORA Assistant</strong>. Ask me anything about <strong>SAIXORA Technology</strong>, <strong>SAIXORA Shield</strong>, <strong>SAIXORA EduPulse</strong>, trials, or tap one of the quick options below.`;
  }

  function getAdminFallback(lang, isEscalation = false) {
    if (lang === "hi") {
      return (isEscalation
        ? `Is specific request (custom pricing, legal/GST, ya account support) ke liye kripya hamare <strong>SAIXORA Administrator</strong> se seedha sampark karein:`
        : `Maaf kijiye, is vishay par mere paas confirmed jankari nahi hai. Iske baare mein jaanne ke liye kripya <strong>SAIXORA Administrator</strong> se sampark karein:`) + CONTACT_BLOCK;
    }
    if (lang === "bn") {
      return (isEscalation
        ? `Ei specific bishoye (custom quote, legal/GST, ba account support) doya kore amader <strong>SAIXORA Administrator</strong>-er sathe jogajog korun:`
        : `Dukkhito, ei bishoye amar kache confirmed tothyo nei. Eita jante doya kore <strong>SAIXORA Administrator</strong>-er sathe jogajog korun:`) + CONTACT_BLOCK;
    }
    return (isEscalation
      ? `For custom tier quotes, legal/GST documentation, OEM agreements, or technical account assistance, please contact the <strong>SAIXORA Administrator</strong> directly:`
      : `I'm sorry, I don't have confirmed details on that right now. To know more about this, please contact the <strong>SAIXORA Administrator</strong>:`) + CONTACT_BLOCK;
  }

  function analyzeAndReply(userText) {
    const trimmed = userText.trim();
    const lang = detectLanguage(trimmed);

    if (/^(hi|hello|hey|hii|helo|namaste|nomoshkar|good\s*(morning|afternoon|evening)|assalamu\s*alaikum)[\s!?.]*$/i.test(trimmed)) {
      return getGreetingReply(lang);
    }
    if (/^(thanks|thank you|thx|shukriya|dhanyabad|dhanyavaad|ok|okay|nice|great|awesome)[\s!?.]*$/i.test(trimmed)) {
      return `You're welcome! Let me know if you'd like to explore <strong>SAIXORA Shield</strong>, book a <strong>7-day free trial</strong>, or reach our team at <a href="tel:+917001644186">${CONTACT_PHONE}</a>.`;
    }

    for (const pattern of ESCALATION_PATTERNS) {
      if (pattern.test(trimmed)) return getAdminFallback(lang, true);
    }

    const { cleaned, tokens } = tokenize(trimmed);
    let bestEntry = null;
    let bestScore = 0;

    for (const entry of KNOWLEDGE_BASE) {
      let score = 0;
      for (const ph of entry.phrases) {
        if (cleaned.includes(ph)) score += 5.0 + ph.split(" ").length * 0.8;
      }
      for (const kw of entry.keywords) {
        if (tokens.includes(kw)) {
          score += 2.2;
        } else if (kw.length >= 5) {
          for (const tok of tokens) {
            if (tok.length >= 5 && levenshtein(tok, kw) <= 1) {
              score += 1.6;
              break;
            }
          }
        }
      }
      score *= entry.weight;
      if (score > bestScore) {
        bestScore = score;
        bestEntry = entry;
      }
    }

    if (bestEntry && bestScore >= 2.2) {
      const langPrefix = lang === "hi"
        ? `<div style="margin-bottom:6px;color:#8ce7ff;font-size:0.75rem;">Yeh rahi confirmed details:</div>`
        : (lang === "bn" ? `<div style="margin-bottom:6px;color:#8ce7ff;font-size:0.75rem;">Ei roilo confirmed tothyo:</div>` : "");
      return langPrefix + bestEntry.answer();
    }

    if (tokens.length >= 2) {
      const pageCards = Array.from(document.querySelectorAll(".feature-card, .legal-section, .story-beat, .app-step-card"));
      let bestCard = null, bestCardScore = 0;
      for (const card of pageCards) {
        const text = (card.textContent || "").toLowerCase();
        let hits = 0;
        for (const t of tokens) {
          if (t.length >= 4 && text.includes(t)) hits++;
        }
        if (hits >= 2 && hits > bestCardScore) {
          bestCardScore = hits;
          bestCard = card;
        }
      }
      if (bestCard) {
        const heading = bestCard.querySelector("h2, h3, strong")?.textContent?.trim() || "From SAIXORA Website";
        const para = bestCard.querySelector("p, span")?.textContent?.trim() || "";
        if (para.length > 24) {
          return `<strong>${heading}</strong><br/>${para}<br/><br/>Need further help? Contact our Administrator at <a href="tel:+917001644186">${CONTACT_PHONE}</a> or <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>.`;
        }
      }
    }

    return getAdminFallback(lang, false);
  }

  // =========================================================================
  // 3. BUILD COMPACT MOVEABLE CHAT UI (NO 2D SVG — REAL 3D girl.vrm PERCHES HERE)
  // =========================================================================
  const root = document.createElement("div");
  root.id = "sx-chat-root";
  root.className = "sx-chat-root show-hint";

  root.innerHTML = `
    <div id="sx-chat-popup" class="sx-chat-popup" role="dialog" aria-label="SAIXORA AI Assistant" aria-hidden="true" data-lenis-prevent data-lenis-prevent-wheel data-lenis-prevent-touch>
      <div class="sx-top-gridline" aria-hidden="true"></div>
      <div class="sx-chat-inner">
        <div id="sx-chat-header" class="sx-chat-header" title="Drag to move chat window">
          <div class="sx-chat-title-wrap">
            <img src="${ASSET_BASE}favicon.png" alt="SAIXORA" />
            <div>
              <div class="sx-chat-title">SAIXORA Assistant</div>
              <div class="sx-chat-sub"><i></i> Online &bull; Drag header to move</div>
            </div>
          </div>
          <div class="sx-header-btns">
            <button id="sx-clear-btn" type="button" class="sx-icon-btn" title="Clear temporary chat" aria-label="Clear chat">&#8635;</button>
            <button id="sx-close-btn" type="button" class="sx-icon-btn" title="Close chat" aria-label="Close chat">&times;</button>
          </div>
        </div>

        <div id="sx-chat-messages" class="sx-chat-messages" aria-live="polite" data-lenis-prevent data-lenis-prevent-wheel data-lenis-prevent-touch></div>

        <div id="sx-presets" class="sx-presets">
          <button type="button" class="sx-preset-btn" data-q="I want Free Trial">I want Free Trial</button>
          <button type="button" class="sx-preset-btn" data-q="What is SAIXORA Shield?">What is SAIXORA Shield?</button>
          <button type="button" class="sx-preset-btn" data-q="SAIXORA Technology Vision?">SAIXORA Technology Vision?</button>
        </div>

        <form id="sx-chat-form" class="sx-chat-form">
          <input id="sx-chat-input" class="sx-chat-input" type="text" placeholder="Ask about SAIXORA Shield, pricing, trials..." autocomplete="off" />
          <button type="submit" class="sx-send-btn">Send</button>
        </form>
      </div>
    </div>

    <button id="sx-chat-fab" type="button" class="sx-chat-fab" aria-label="Open SAIXORA AI Assistant" aria-expanded="false" title="Click to chat or drag to move">
      <span class="sx-fab-tooltip">Ask SAIXORA Assistant</span>
      <img src="${ASSET_BASE}favicon.png" alt="SAIXORA Assistant" />
      <span class="sx-fab-status"></span>
    </button>
  `;

  document.body.appendChild(root);

  const fabBtn     = document.getElementById("sx-chat-fab");
  const popupEl    = document.getElementById("sx-chat-popup");
  const headerEl   = document.getElementById("sx-chat-header");
  const closeBtn   = document.getElementById("sx-close-btn");
  const clearBtn   = document.getElementById("sx-clear-btn");
  const messagesEl = document.getElementById("sx-chat-messages");
  const formEl     = document.getElementById("sx-chat-form");
  const inputEl    = document.getElementById("sx-chat-input");

  setTimeout(() => root.classList.remove("show-hint"), 5500);

  // =========================================================================
  // 4. HARD SCROLL ISOLATION (Scrolling inside Chat NEVER scrolls main page)
  // =========================================================================
  popupEl.addEventListener("wheel", (e) => {
    e.stopPropagation();
    const canScroll = messagesEl.scrollHeight > messagesEl.clientHeight;
    if (!canScroll) {
      e.preventDefault();
      return;
    }
    if (!messagesEl.contains(e.target)) {
      messagesEl.scrollTop += e.deltaY;
      e.preventDefault();
      return;
    }
    const atTop = messagesEl.scrollTop <= 0 && e.deltaY < 0;
    const atBottom = messagesEl.scrollTop + messagesEl.clientHeight >= messagesEl.scrollHeight - 1 && e.deltaY > 0;
    if (atTop || atBottom) {
      e.preventDefault();
    }
  }, { passive: false });

  popupEl.addEventListener("touchmove", (e) => {
    e.stopPropagation();
  }, { passive: true });

  // =========================================================================
  // 5. MOVEABLE DRAG CONTROLLER FOR BOTH FAB ICON & CHAT POPUP
  // =========================================================================
  window.SX_CHAT_DRAGGING = false;
  let popupHasCustomPos = false;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function keepInsideViewport(el, minTop = 12) {
    if (!el.style.left || !el.style.top) return;
    const r = el.getBoundingClientRect();
    const maxL = Math.max(8, window.innerWidth - r.width - 8);
    const maxT = Math.max(minTop, window.innerHeight - r.height - 8);
    el.style.left = `${clamp(parseFloat(el.style.left), 8, maxL)}px`;
    el.style.top  = `${clamp(parseFloat(el.style.top), minTop, maxT)}px`;
  }

  // 5A. Draggable FAB (distinguishes click vs drag cleanly)
  let fabDrag = null;
  let suppressFabClick = false;

  fabBtn.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const r = fabBtn.getBoundingClientRect();
    fabDrag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: r.left,
      origTop: r.top,
      w: r.width,
      h: r.height,
      moved: false
    };
    fabBtn.setPointerCapture(e.pointerId);
  });

  fabBtn.addEventListener("pointermove", (e) => {
    if (!fabDrag || e.pointerId !== fabDrag.id) return;
    const dx = e.clientX - fabDrag.startX;
    const dy = e.clientY - fabDrag.startY;
    if (!fabDrag.moved && Math.hypot(dx, dy) > 6) {
      fabDrag.moved = true;
      suppressFabClick = true;
      window.SX_CHAT_DRAGGING = true;
      fabBtn.classList.add("is-dragging");
      fabBtn.style.right = "auto";
      fabBtn.style.bottom = "auto";
    }
    if (fabDrag.moved) {
      const nextL = clamp(fabDrag.origLeft + dx, 8, window.innerWidth - fabDrag.w - 8);
      const nextT = clamp(fabDrag.origTop + dy, 84, window.innerHeight - fabDrag.h - 8);
      fabBtn.style.left = `${nextL}px`;
      fabBtn.style.top  = `${nextT}px`;
    }
  });

  function endFabDrag(e) {
    if (!fabDrag || e.pointerId !== fabDrag.id) return;
    if (fabBtn.hasPointerCapture(e.pointerId)) fabBtn.releasePointerCapture(e.pointerId);
    fabBtn.classList.remove("is-dragging");
    window.SX_CHAT_DRAGGING = false;
    fabDrag = null;
    if (suppressFabClick) {
      setTimeout(() => { suppressFabClick = false; }, 60);
    }
  }
  fabBtn.addEventListener("pointerup", endFabDrag);
  fabBtn.addEventListener("pointercancel", endFabDrag);

  // 5B. Draggable Chat Popup (via header bar, leaving >= 96px top headroom for 3D girl.vrm)
  let popDrag = null;

  headerEl.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const r = popupEl.getBoundingClientRect();
    popDrag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origLeft: r.left,
      origTop: r.top,
      w: r.width,
      h: r.height
    };
    popupHasCustomPos = true;
    window.SX_CHAT_DRAGGING = true;
    popupEl.classList.add("is-dragging");
    popupEl.style.right = "auto";
    popupEl.style.bottom = "auto";
    popupEl.style.left = `${r.left}px`;
    popupEl.style.top  = `${r.top}px`;
    headerEl.setPointerCapture(e.pointerId);
  });

  headerEl.addEventListener("pointermove", (e) => {
    if (!popDrag || e.pointerId !== popDrag.id) return;
    const dx = e.clientX - popDrag.startX;
    const dy = e.clientY - popDrag.startY;
    const minTop = window.innerWidth <= 768 ? 84 : 112;
    const nextL = clamp(popDrag.origLeft + dx, 8, Math.max(8, window.innerWidth - popDrag.w - 8));
    const nextT = clamp(popDrag.origTop + dy, minTop, Math.max(minTop, window.innerHeight - popDrag.h - 8));
    popupEl.style.left = `${nextL}px`;
    popupEl.style.top  = `${nextT}px`;
  });

  function endPopDrag(e) {
    if (!popDrag || e.pointerId !== popDrag.id) return;
    if (headerEl.hasPointerCapture(e.pointerId)) headerEl.releasePointerCapture(e.pointerId);
    popupEl.classList.remove("is-dragging");
    window.SX_CHAT_DRAGGING = false;
    popDrag = null;
  }
  headerEl.addEventListener("pointerup", endPopDrag);
  headerEl.addEventListener("pointercancel", endPopDrag);

  window.addEventListener("resize", () => {
    keepInsideViewport(fabBtn, 84);
    keepInsideViewport(popupEl, window.innerWidth <= 768 ? 84 : 112);
  });

  // =========================================================================
  // 6. MESSAGES, PRESETS & 3D ASSISTANT SYNC EVENTS
  // =========================================================================
  function addMessage(html, sender) {
    const div = document.createElement("div");
    div.className = `sx-msg ${sender}`;
    div.innerHTML = html;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function resetConversation() {
    messagesEl.innerHTML = "";
    addMessage(
      `Hi! I'm your <strong>SAIXORA Assistant</strong>. Ask me about <strong>SAIXORA Shield</strong>, <strong>SAIXORA EduPulse</strong>, trials, or tap a quick question below.`,
      "bot"
    );
  }
  resetConversation();

  function setTalkingState(talking) {
    window.dispatchEvent(new CustomEvent("sx-chat-talking", { detail: { talking } }));
  }

  function handleUserQuery(text) {
    const clean = text.trim();
    if (!clean) return;

    const safeUser = clean.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    addMessage(safeUser, "user");

    setTalkingState(true);
    const typingEl = addMessage(`<span class="sx-typing"><i></i><i></i><i></i></span>`, "bot");

    const delay = 360 + Math.min(340, clean.length * 6);
    setTimeout(() => {
      typingEl.remove();
      addMessage(analyzeAndReply(clean), "bot");
      setTimeout(() => setTalkingState(false), 1200);
    }, delay);
  }

  function anchorPopupNearFab() {
    if (popupHasCustomPos) return;
    const f = fabBtn.getBoundingClientRect();
    const pW = Math.min(372, window.innerWidth - 28);
    const pH = Math.min(475, window.innerHeight - 185);
    const minTop = window.innerWidth <= 768 ? 84 : 112;

    let left = f.right - pW;
    let top  = f.top - pH - 14;
    if (top < minTop) top = f.bottom + 14;

    left = clamp(left, 12, Math.max(12, window.innerWidth - pW - 12));
    top  = clamp(top, minTop, Math.max(minTop, window.innerHeight - pH - 12));

    popupEl.style.right = "auto";
    popupEl.style.bottom = "auto";
    popupEl.style.left = `${left}px`;
    popupEl.style.top  = `${top}px`;
  }

  function togglePopup(forceState) {
    const open = typeof forceState === "boolean" ? forceState : !root.classList.contains("is-open");
    if (open) anchorPopupNearFab();
    root.classList.toggle("is-open", open);
    fabBtn.setAttribute("aria-expanded", String(open));
    popupEl.setAttribute("aria-hidden", String(!open));
    window.dispatchEvent(new CustomEvent("sx-chat-state", { detail: { open } }));
    if (open) {
      setTimeout(() => inputEl && inputEl.focus(), 160);
    }
  }

  fabBtn.addEventListener("click", () => {
    if (suppressFabClick) return;
    togglePopup();
  });
  closeBtn.addEventListener("click", () => togglePopup(false));
  clearBtn.addEventListener("click", () => resetConversation());

  document.querySelectorAll(".sx-preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const q = btn.getAttribute("data-q") || btn.textContent;
      handleUserQuery(q);
    });
  });

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = inputEl.value;
    if (!val.trim()) return;
    inputEl.value = "";
    handleUserQuery(val);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && root.classList.contains("is-open")) {
      togglePopup(false);
    }
  });
})();