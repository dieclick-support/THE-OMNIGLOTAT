/* Language list and translate buttons. Load this BEFORE script.js, which calls fitList(). */
const list = document.getElementById("list"),
    status = document.getElementById("status");

// Roughly ordered by total speakers,   around one million
const LANGS = [
    ["en", "English"],
    ["zh-CN", "中文"],
    ["hi", "हिन्दी"],
    ["es", "Español"],
    ["ar", "العربية"],
    ["fr", "Français"],
    ["bn", "বাংলা"],
    ["pt", "Português"],
    ["id", "Bahasa Indonesia"],
    ["ur", "اردو"],
    ["ru", "Русский"],
    ["de", "Deutsch"],
    ["ja", "日本語"],
    ["mr", "मराठी"],
    ["vi", "Tiếng Việt"],
    ["te", "తెలుగు"],
    ["ms", "Bahasa Melayu"],
    ["sw", "Kiswahili"],
    ["ha", "Hausa"],
    ["tr", "Türkçe"],
    ["pa-Arab", "پنجابی"],
    ["tl", "Tagalog"],
    ["ta", "தமிழ்"],
    ["yue", "粵語"],
    ["fa", "فارسی"],
    ["ko", "한국어"],
    ["am", "አማርኛ"],
    ["th", "ไทย"],
    ["jw", "Basa Jawa"],
    ["it", "Italiano"],
    ["gu", "ગુજરાતી"],
    ["kn", "ಕನ್ನಡ"],
    ["bho", "भोजपुरी"],
    ["yo", "Yorùbá"],
    ["or", "ଓଡ଼ିଆ"],
    ["my", "မြန်မာ"],
    ["mwr", "मारवाड़ी"],
    ["su", "Basa Sunda"],
    ["pl", "Polski"],
    ["uk", "Українська"],
    ["ml", "മലയാളം"],
    ["ig", "Igbo"],
    ["uz", "Oʻzbekcha"],
    ["sd", "سنڌي"],
    ["om", "Afaan Oromoo"],
    ["ps", "پښتو"],
    ["mai", "मैथिली"],
    ["ro", "Română"],
    ["nl", "Nederlands"],
    ["ff", "Fulfulde"],
    ["pa", "ਪੰਜਾਬੀ"],
    ["awa", "अवधी"],
    ["ln", "Lingála"],
    ["ne", "नेपाली"],
    ["ceb", "Cebuano"],
    ["mg", "Malagasy"],
    ["km", "ខ្មែរ"],
    ["si", "සිංහල"],
    ["so", "Soomaali"],
    ["as", "অসমীয়া"],
    ["az", "Azərbaycanca"],
    ["ku", "Kurdî"],
    ["ckb", "کوردی"],
    ["zu", "isiZulu"],
    ["el", "Ελληνικά"],
    ["mad", "Madhurâ"],
    ["hu", "Magyar"],
    ["kk", "Қазақша"],
    ["cs", "Čeština"],
    ["sv", "Svenska"],
    ["scn", "Sicilianu"],
    ["vec", "Vèneto"],
    ["tpi", "Tok Pisin"],
    ["lmo", "Lombard"],
    ["rw", "Ikinyarwanda"],
    ["ny", "Chichewa"],
    ["ak", "Twi"],
    ["sn", "chiShona"],
    ["wo", "Wolof"],
    ["ht", "Kreyòl Ayisyen"],
    ["shn", "လိၵ်ႈတႆး"],
    ["jam", "Patwa"],
    ["fa-AF", "دری"],
    ["ilo", "Ilokano"],
    ["ug", "ئۇيغۇرچە"],
    ["xh", "isiXhosa"],
    ["af", "Afrikaans"],
    ["ktu", "Kituba"],
    ["rn", "Ikirundi"],
    ["iw", "עברית"],
    ["sr", "Српски"],
    ["bg", "Български"],
    ["ca", "Català"],
    ["qu", "Runasimi"],
    ["bm", "Bamanankan"],
    ["ti", "ትግርኛ"],
    ["sat", "ᱥᱟᱱᱛᱟᱲᱤ"],
    ["bal", "بلوچی"],
    ["tg", "Тоҷикӣ"],
    ["min", "Minangkabau"],
    ["hil", "Hiligaynon"],
    ["be", "Беларуская"],
    ["hy", "Հայերեն"],
    ["da", "Dansk"],
    ["fi", "Suomi"],
    ["sk", "Slovenčina"],
    ["no", "Norsk"],
    ["hr", "Hrvatski"],
    ["lg", "Luganda"],
    ["ki", "Gĩkũyũ"],
    ["st", "Sesotho"],
    ["tn", "Setswana"],
    ["nso", "Sepedi"],
    ["ts", "Xitsonga"],
    ["kr", "Kanuri"],
    ["sq", "Shqip"],
    ["ka", "ქართული"],
    ["mn", "Монгол"],
    ["tk", "Türkmençe"],
    ["ky", "Кыргызча"],
    ["tt", "Татарча"],
    ["lo", "ລາວ"],
    ["gn", "Avañe’ẽ"],
    ["ay", "Aymar aru"],
    ["ee", "Eʋegbe"],
    ["kri", "Krio"],
    ["luo", "Dholuo"],
    ["bem", "Ichibemba"],
    ["kg", "Kikongo"],
    ["bew", "Betawi"],
    ["ban", "Basa Bali"],
    ["bjn", "Banjar"],
    ["war", "Winaray"],
    ["gom", "कोंकणी"],
    ["mak", "Makassar"],
    ["pag", "Pangasinan"],
    ["ach", "Acholi"],
    ["bo", "བོད་ཡིག"],
    ["doi", "डोगरी"],
    ["lt", "Lietuvių"],
    ["bs", "Bosanski"],
    ["gl", "Galego"],
    ["sl", "Slovenščina"],
    ["mk", "Македонски"],
    ["lv", "Latviešu"],
    ["et", "Eesti"],
    ["bik", "Bikol"],
    ["pam", "Kapampangan"],
    ["mni-Mtei", "ꯃꯤꯇꯩꯂꯣꯟ"],
    ["din", "Thuɔŋjäŋ"],
    ["tiv", "Tiv"],
    ["fon", "Fɔ̀ngbè"],
    ["ve", "Tshivenḓa"],
    ["nr", "isiNdebele"],
    ["ss", "siSwati"],
    ["btx", "Batak Karo"],
    ["bbc", "Batak Toba"],
    ["ace", "Acèh"],
    ["dyu", "Dioula"],
    ["tum", "chiTumbuka"],
];

/* ---------- Languages ----------
   Buttons reload this page through Google Translate, so it must be online (http/https).
   Browser translation works on its own, because all the text is real HTML. */
/* Are we already looking at a translated copy? Then work out the original address. */
const proxied = location.hostname.endsWith(".translate.goog");
const params = new URLSearchParams(location.search);
const current = proxied ? params.get("_x_tr_tl") : "en";
function originalURL() {
    if (!proxied) return location.href;
    const host = location.hostname
        .replace(/\.translate\.goog$/, "")
        .replace(/--/g, "\u0000")
        .replace(/-/g, ".")
        .replace(/\u0000/g, "-");
    for (const k of [...params.keys()]) if (k.startsWith("_x_tr_")) params.delete(k);
    const q = params.toString();
    return "https://" + host + location.pathname + (q ? "?" + q : "");
}
function translateTo(code) {
    if (!location.protocol.startsWith("http")) {
        status.textContent =
            "These buttons work once the page is online. For now, use your browser’s “Translate” option.";
        return;
    }
    const url = originalURL();
    location.assign(
        code === "en"
            ? url
            : "https://translate.google.com/translate?sl=en&tl=" + code + "&u=" + encodeURIComponent(url)
    );
}

/* The visitor's language goes first, everything else is shuffled */
const ALIASES = { he: "iw", jv: "jw", nb: "no", nn: "no", fil: "tl" }; // browser code -> code used in LANGS

function findMine() {
    // on a translated copy use that language, otherwise the browser's
    const wanted = (proxied && current) || navigator.languages?.[0] || navigator.language || "en";
    const [first, ...rest] = wanted.toLowerCase().split("-");
    const base = ALIASES[first] || first;
    const full = [base, ...rest].join("-");

    return (
        LANGS.find(([c]) => c.toLowerCase() === full) ||
        LANGS.find(([c]) => c.toLowerCase() === base) ||
        LANGS.find(([c]) => c.toLowerCase().startsWith(base + "-")) ||
        LANGS[0] // not in the list: English
    );
}

const mine = findMine();
const others = LANGS.filter((lang) => lang !== mine);
for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
}

for (const [code, name] of [mine, ...others]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = name;
    b.lang = code;
    b.dir = "auto";
    b.setAttribute("aria-pressed", code === current);
    b.onclick = () => translateTo(code);
    list.append(b);
}
function fitList() {
    const n = LANGS.length,
        gap = 2,
        w0 = list.clientWidth,
        h0 = list.clientHeight;
    let best = { size: 0 };
    for (let cols = 2; cols <= 9; cols++) {
        const rows = Math.ceil(n / cols);
        const w = (w0 - gap * (cols - 1)) / cols,
            h = (h0 - gap * (rows - 1)) / rows;
        const size = Math.min(h * 0.48, w / 7, 16);
        if (size > best.size) best = { size, cols, h };
    }
    const tooSmall = best.size < 9; /* small screens: the list scrolls on its own */
    list.style.gridTemplateColumns = `repeat(${tooSmall ? Math.max(2, Math.floor(w0 / 64)) : best.cols},minmax(0,1fr))`;
    list.style.gridAutoRows = tooSmall ? "28px" : best.h + "px";
    let size = tooSmall ? 10 : best.size;
    let crowded = [...list.children];
    for (const b of crowded) b.style.fontSize = size + "px";
    /* shrink only the names that do not fit, checking them all before changing any */
    while (crowded.length && size > 6) {
        crowded = crowded.filter((b) => b.scrollHeight > b.clientHeight || b.scrollWidth > b.clientWidth);
        size -= 0.5;
        for (const b of crowded) b.style.fontSize = size + "px";
    }
}