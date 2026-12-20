/// <reference path="./plugin.d.ts" />

// Indicator Badges: adds small colored badges next to the title of torrent results.
//   Cached   (green)  your debrid service (e.g. TorBox) already has it, plays instantly
//   Blu-ray  (blue)   Blu-ray release (BD, BDRip, Blu-ray...)
//   Remux    (red)    untouched Blu-ray remux
//   WEB      (yellow) web release (WEB-DL, WEBRip, Crunchyroll, Netflix...)
//   German   (black-red-gold) has German audio
//   Last used (purple) the release group you picked last time for this anime
// Results with 0 seeders that your debrid service doesn't have cached are faded out.
// It reads nothing from your account and sends nothing anywhere; it only changes how the result list looks.

function init() {
    $ui.register((ctx) => {
        const ITEM = "[data-torrent-preview-item]"

        const BASE = [
            "display:inline-flex", "flex:none", "align-items:center", "gap:0.3rem",
            "border-radius:var(--radius-md, 0.5rem)", "font-size:0.75rem", "font-weight:600",
            "line-height:1", "padding:0.3rem 0.55rem", "white-space:nowrap", "letter-spacing:0.01em",
        ].join(";")

        const ICONS = {
            disc: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/>',
            globe: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 6h-2.9a15.7 15.7 0 0 0-1.4-3.6A8 8 0 0 1 18.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8.2 8.2 0 0 1 0-4h3.4a16.5 16.5 0 0 0 0 4H4.3zm.8 2h2.9c.3 1.3.8 2.5 1.4 3.6A8 8 0 0 1 5.1 16zM8 8H5.1a8 8 0 0 1 4.3-3.6C8.8 5.5 8.3 6.7 8 8zm4 12c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 0 1 0-4h4.6a14.7 14.7 0 0 1 0 4zm.3 5.6c.6-1.1 1.1-2.3 1.4-3.6h2.9a8 8 0 0 1-4.3 3.6zm1.7-5.6a16.5 16.5 0 0 0 0-4h3.4a8.2 8.2 0 0 1 0 4h-3.4z"/>',
        }

        const BADGES = {
            cached: { label: "Cached", icon: "", css: "background:#15803d;color:#ffffff", title: "Instantly available on your debrid service" },
            remux: { label: "Remux", icon: "disc", css: "background:#b91c1c;color:#ffffff", title: "Untouched Blu-ray remux" },
            bd: { label: "Blu-ray", icon: "disc", css: "background:#1d4ed8;color:#ffffff", title: "Blu-ray release" },
            web: { label: "WEB", icon: "globe", css: "background:#facc15;color:#1c1917", title: "Web release" },
            ger: { label: "German", icon: "", flag: true, css: "background:#0b0b0b;color:#FFCE00;border:1px solid rgba(255,206,0,.45)", title: "German audio" },
            last: { label: "Last used", icon: "", css: "background:#7c3aed;color:#ffffff", title: "The release group you picked last time for this anime" },
        }
        const FLAG = '<svg width="14" height="10" viewBox="0 0 5 3" aria-hidden="true" style="display:block;border-radius:2px;flex:none"><rect width="5" height="1" y="0" fill="#000"/><rect width="5" height="1" y="1" fill="#DD0000"/><rect width="5" height="1" y="2" fill="#FFCE00"/></svg>'

        function german(n) {
            return /\bGer(?:man)?[\s._-]*(?:Dub(?:bed)?|DL)\b|\bGerDub\b|\bDeutsch\b|\[DF\]|\bGER[\s._-]*(?:BD|DL|Dub|Remux|[+&\/])|\b(?:JAP|JPN|JA)[\s._-]*[+&\/][\s._-]*GER\b|\bGerman[\s._-]*(?:Jap(?:anese)?|ver)\b/.test(n) ||
                /\bgerman[\s._-]*dub|\bdeutsch\b|\bgerdub\b/i.test(n) || /\bAudio\b[^\]\)]*\bGER\b/i.test(n) ||
                (/\bGerman\b/i.test(n) && !/\bGerman[\s._-]*Sub/i.test(n))
        }

        // Remember which release group you pick per anime
        let currentId = ""
        ctx.screen.onNavigate((e) => { currentId = (e.searchParams && e.searchParams.id) || "" })
        function lastUsed(id) { try { return (id && $storage.get("last." + id)) || "" } catch (e) { return "" } }
        const clickBound = new Set()
        const faded = new Map()
        const cleanGroup = (g) => String(g || "").replace(/^⚡\s*/, "").trim()

        const WEB_GROUPS = /^\[(?:SubsPlease|Erai-raws|HorribleSubs|ToonsHub|Tsundere-Raws|SubsPlus\+|Yameii|VARYG|ASW|DKB)\]/i

        function source(name) {
            const n = name || ""
            if (/\bremux\b|\bBDMV\b/i.test(n)) return "remux"
            if (/\b(?:BD(?:Rip)?|BRRip|Blu[\s._-]?Ray|BD\d{3,4}p?|UHD[\s._-]?BD)\b/i.test(n)) return "bd"
            if (/\bWEB(?:[\s._-]?(?:DL|Rip))?\b|\bWEB\d{3,4}p?\b/i.test(n) ||
                /\b(?:CR|AMZN|NF|DSNP|HIDIVE|HIDI|ADN|ABEMA|Baha|B-Global|Crunchyroll|Funimation|Netflix)\b/.test(n) ||
                WEB_GROUPS.test(n) || /\(Weekly\)|\[Weekly\]/i.test(n)) return "web"
            return ""
        }

        function badgeHtml(key) {
            const b = BADGES[key]
            const icon = b.flag ? FLAG : b.icon
                ? '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + ICONS[b.icon] + "</svg>"
                : ""
            return '<span data-indicator-badge="' + key + '" title="' + b.title + '" style="' + BASE + ";" + b.css + '">' +
                icon + "<span>" + b.label + "</span></span>"
        }

        // One run per result at a time: Seanime can report the same result twice in quick
        // succession, and two overlapping runs would each add a badge row.
        const busy = new Map(), rerun = new Set()
        async function decorate(item) {
            const since = busy.get(item.id)
            if (since && Date.now() - since < 4000) { rerun.add(item.id); return }
            busy.set(item.id, Date.now())
            await decorateOnce(item)   // catches its own errors; no try/finally (Seanime's engine can crash on it)
            busy.delete(item.id)
            if (rerun.delete(item.id)) decorate(item)
        }

        async function decorateOnce(item) {
            try {
                const title = await item.queryOne("[data-torrent-preview-item-title]")
                if (!title) return
                const cached = !!(await item.queryOne("[data-torrent-preview-item-debrid-cached-badge]"))
                const name = (item.attributes && item.attributes["data-torrent-name"]) || (await item.getAttribute("data-torrent-name")) || ""
                const keys = []
                if (cached) keys.push("cached")
                const src = source(name)
                if (src) keys.push(src)
                if (german(name)) keys.push("ger")
                const group = cleanGroup(item.attributes && item.attributes["data-release-group"])
                const last = lastUsed(currentId)
                if (group && last && group.toLowerCase() === String(last).toLowerCase()) keys.push("last")

                // Remember the group when you pick this result
                if (!clickBound.has(item.id)) {
                    clickBound.add(item.id)
                    item.addEventListener("click", () => {
                        try { if (currentId && group) $storage.set("last." + currentId, group) } catch (e) { }
                    })
                }

                // Fade out dead torrents (0 seeders) unless they're cached
                const text = (await item.getText()) || ""
                const dead = !cached && /\bNo\s*seeders?\b|(?:^|\D)0\s*seeders?\b/i.test(text)
                if (faded.get(item.id) !== dead) {
                    faded.set(item.id, dead)
                    if (dead) item.setStyle("opacity", "0.45")
                    else item.removeStyle("opacity")
                }
                const wanted = keys.join(",")

                // Keep exactly one badge row; clear any leftovers
                const existing = await title.query("[data-indicator-badges]")
                if (existing.length === 1 && (await existing[0].getAttribute("data-indicator-badges")) === wanted) return
                for (const el of existing) el.remove()
                if (!keys.length) return

                const box = await ctx.dom.createElement("span")
                box.setAttribute("data-indicator-badges", wanted)
                box.setCssText("display:inline-flex;flex:none;gap:0.35rem;margin-left:0.25rem;align-items:center")
                box.setInnerHTML(keys.map(badgeHtml).join(""))
                title.append(box)
            } catch (e) {
                console.error("Indicator Badges: " + e)
            }
        }

        ctx.dom.onReady(() => {
            ctx.screen.loadCurrent()
            ctx.dom.observe(ITEM, (items) => {
                for (const item of items) decorate(item)
            })
        })
    })
}
