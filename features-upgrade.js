/* ==========================================================================
   貓咪大戰爭 圖鑑與資訊網 — 互動功能升級模組
   包含：三套主題切換、首頁輪播 Banner、每日一貓、收藏進度追蹤、
        貓咪針對屬性進階篩選與排序、卡片進化預覽、模擬轉蛋機
   ========================================================================== */

(function() {
    "use strict";

    // =========================================================================
    // 1. 主題配色切換 (sunny / blue / dark)
    // =========================================================================
    var THEMES = [
        { id: "sunny", label: "☀️ 暖黃漫畫" },
        { id: "blue",  label: "💙 日系清爽" },
        { id: "dark",  label: "🌙 暗夜霓虹" }
    ];

    function getSavedTheme() {
        var t = localStorage.getItem("bc_theme") || "sunny";
        for (var i = 0; i < THEMES.length; i++) {
            if (THEMES[i].id === t) return t;
        }
        return "sunny";
    }

    function applyTheme(themeId) {
        if (themeId === "sunny") {
            document.documentElement.removeAttribute("data-theme");
            document.body.removeAttribute("data-theme");
        } else {
            document.documentElement.setAttribute("data-theme", themeId);
            document.body.setAttribute("data-theme", themeId);
        }
        localStorage.setItem("bc_theme", themeId);

        var btn = document.getElementById("theme-switch-btn");
        if (btn) {
            for (var i = 0; i < THEMES.length; i++) {
                if (THEMES[i].id === themeId) {
                    btn.textContent = THEMES[i].label;
                    btn.title = "目前主題：" + THEMES[i].label + "（點擊切換配色）";
                    break;
                }
            }
        }
    }

    window.cycleTheme = function() {
        var cur = getSavedTheme();
        var nextIdx = 0;
        for (var i = 0; i < THEMES.length; i++) {
            if (THEMES[i].id === cur) {
                nextIdx = (i + 1) % THEMES.length;
                break;
            }
        }
        applyTheme(THEMES[nextIdx].id);
    };

    // =========================================================================
    // 2. 導覽列高亮與站內快速跳轉稀有度
    // =========================================================================
    window.updateNavActiveState = function(pageId) {
        var map = {
            "home": "home",
            "unit-detail": "home",
            "cats": "cats",
            "enemies": "enemies",
            "enemy-detail": "enemies",
            "gacha": "gacha",
            "materials": "materials",
            "about": "about"
        };
        var activeKey = map[pageId] || "home";
        document.querySelectorAll("#top-nav a[data-nav]").forEach(function(a) {
            a.classList.toggle("nav-active", a.getAttribute("data-nav") === activeKey);
        });
    };

    window.jumpToRarityInSite = function(rarityName) {
        if (typeof switchContent === "function") {
            switchContent("home");
        }
        var btn = document.querySelector('#rarity-tabs .rarity-tab[data-rarity="' + rarityName + '"]');
        if (typeof filterRarity === "function") {
            filterRarity(rarityName, btn || null, 1);
        }
        var titleEl = document.getElementById("catalog-title");
        if (titleEl) {
            titleEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    // =========================================================================
    // 3. 首頁互動輪播 Banner
    // =========================================================================
    var bannerIndex = 0;
    var bannerTimer = null;

    function renderBannerPos() {
        var track = document.getElementById("banner-slides");
        if (!track) return;
        var count = track.children.length;
        if (count === 0) return;
        bannerIndex = ((bannerIndex % count) + count) % count;
        track.style.transform = "translateX(-" + (bannerIndex * 100) + "%)";

        document.querySelectorAll("#banner-dots .banner-dot").forEach(function(dot, idx) {
            dot.classList.toggle("active", idx === bannerIndex);
        });
    }

    window.moveBannerSlide = function(delta) {
        bannerIndex += delta;
        renderBannerPos();
        restartBannerAuto();
    };

    window.goBannerSlide = function(idx) {
        bannerIndex = idx;
        renderBannerPos();
        restartBannerAuto();
    };

    function restartBannerAuto() {
        if (bannerTimer) clearInterval(bannerTimer);
        bannerTimer = setInterval(function() {
            bannerIndex += 1;
            renderBannerPos();
        }, 5500);
    }

    function initBannerCarousel() {
        var box = document.getElementById("banner-carousel");
        if (!box) return;
        renderBannerPos();
        restartBannerAuto();
        box.addEventListener("mouseenter", function() {
            if (bannerTimer) clearInterval(bannerTimer);
        });
        box.addEventListener("mouseleave", function() {
            restartBannerAuto();
        });
    }

    // =========================================================================
    // 4. 我的貓咪收藏（已擁有標記，存於 localStorage）
    // =========================================================================
    var ownedSet = new Set();
    window.catFilterState = {
        traitId: null,
        onlyOwned: false,
        sortMode: "id-asc"
    };

    function loadOwnedCats() {
        try {
            var raw = localStorage.getItem("bc_owned_cats");
            if (raw) {
                var arr = JSON.parse(raw);
                if (Array.isArray(arr)) {
                    arr.forEach(function(id) { ownedSet.add(Number(id)); });
                }
            }
        } catch (e) {}
    }

    function saveOwnedCats() {
        try {
            localStorage.setItem("bc_owned_cats", JSON.stringify(Array.from(ownedSet)));
        } catch (e) {}
    }

    window.isCatOwned = function(catId) {
        return ownedSet.has(Number(catId));
    };

    window.updateOwnedUI = function() {
        var total = (typeof allCats !== "undefined" && allCats.length) ? allCats.length : 888;
        var count = ownedSet.size;
        var pct = total > 0 ? Math.round((count / total) * 1000) / 10 : 0;

        var navCount = document.getElementById("nav-fav-count");
        if (navCount) navCount.textContent = count;

        var sideCount = document.getElementById("side-owned-count");
        if (sideCount) sideCount.textContent = count + " / " + total;

        var sidePct = document.getElementById("side-owned-pct");
        if (sidePct) sidePct.textContent = pct + "%";

        var sideBar = document.getElementById("side-owned-bar");
        if (sideBar) sideBar.style.width = Math.min(100, pct) + "%";

        var onlyBtn = document.getElementById("cat-only-owned-btn");
        if (onlyBtn) onlyBtn.classList.toggle("active", window.catFilterState.onlyOwned);

        var navFavBtn = document.getElementById("nav-fav-filter-btn");
        if (navFavBtn) navFavBtn.classList.toggle("active-fav", window.catFilterState.onlyOwned);
    };

    window.toggleOwnedCat = function(catId, evt) {
        if (evt) evt.stopPropagation();
        var idNum = Number(catId);
        if (ownedSet.has(idNum)) {
            ownedSet.delete(idNum);
        } else {
            ownedSet.add(idNum);
        }
        saveOwnedCats();
        window.updateOwnedUI();

        if (window.catFilterState.onlyOwned) {
            window.applyCatExtraFilters(1);
        } else {
            var btn = document.querySelector('.cat-fav-btn[data-cat-id="' + idNum + '"]');
            if (btn) {
                var owned = ownedSet.has(idNum);
                btn.classList.toggle("owned", owned);
                btn.textContent = owned ? "★" : "☆";
                btn.title = owned ? "已標記擁有（點擊取消）" : "點擊加入已擁有收藏";
                var card = btn.closest(".cat-card");
                if (card) card.classList.toggle("is-owned", owned);
            }
        }
    };

    window.toggleOnlyOwnedCats = function(jumpHome) {
        window.catFilterState.onlyOwned = !window.catFilterState.onlyOwned;
        if (jumpHome && typeof switchContent === "function") {
            switchContent("home");
        }
        window.updateOwnedUI();
        window.applyCatExtraFilters(1);
    };

    window.clearOwnedCats = function() {
        if (ownedSet.size === 0) return;
        if (!confirm("確定要清空所有已收藏的貓咪紀錄嗎？")) return;
        ownedSet.clear();
        saveOwnedCats();
        window.catFilterState.onlyOwned = false;
        window.updateOwnedUI();
        window.applyCatExtraFilters(1);
    };

    // =========================================================================
    // 5. 貓咪針對屬性進階篩選與排序
    // =========================================================================
    var CAT_TRAIT_LIST = [
        { id: 0,  name: "紅色" },
        { id: 1,  name: "飄浮" },
        { id: 2,  name: "黑色" },
        { id: 3,  name: "鋼鐵" },
        { id: 4,  name: "天使" },
        { id: 5,  name: "異星" },
        { id: 6,  name: "不死" },
        { id: 7,  name: "古代" },
        { id: 8,  name: "無屬性" },
        { id: 11, name: "惡魔" }
    ];

    function catHasTargetTrait(catId, traitId) {
        var details = window.CAT_UNIT_DETAILS;
        if (!details || !details[catId] || !details[catId].forms) return false;
        var forms = details[catId].forms;
        for (var i = 0; i < forms.length; i++) {
            var trI = forms[i].trI;
            if (Array.isArray(trI) && trI.indexOf(traitId) !== -1) {
                return true;
            }
        }
        return false;
    }

    function initCatTraitFilter() {
        var box = document.getElementById("cat-trait-tabs");
        if (!box) return;
        var iconMap = window.CAT_ICON_MAP || {};
        var html = '<button type="button" class="cat-trait-pill active" data-trait="all" onclick="selectCatTraitFilter(null)">全部屬性</button>';
        CAT_TRAIT_LIST.forEach(function(tr) {
            var ico = iconMap["tr_" + tr.id];
            html += '<button type="button" class="cat-trait-pill" data-trait="' + tr.id + '" onclick="selectCatTraitFilter(' + tr.id + ')">' +
                (ico ? '<img src="' + ico + '" alt="' + tr.name + '">' : '') +
                '<span>' + tr.name + '</span></button>';
        });
        box.innerHTML = html;
    }

    window.selectCatTraitFilter = function(traitId) {
        window.catFilterState.traitId = (window.catFilterState.traitId === traitId) ? null : traitId;
        document.querySelectorAll("#cat-trait-tabs .cat-trait-pill").forEach(function(btn) {
            var val = btn.getAttribute("data-trait");
            var isAct = (window.catFilterState.traitId === null && val === "all") ||
                        (window.catFilterState.traitId !== null && val === String(window.catFilterState.traitId));
            btn.classList.toggle("active", isAct);
        });
        window.applyCatExtraFilters(1);
    };

    window.onCatSortChange = function(val) {
        window.catFilterState.sortMode = val || "id-asc";
        window.applyCatExtraFilters(1);
    };

    window.applyCatExtraFilters = function(targetPage) {
        if (typeof allCats === "undefined" || typeof goToCatPage !== "function") return;

        var rawKeyword = (document.getElementById("cat-search-input") && document.getElementById("cat-search-input").value.trim()) || "";
        var list;

        if (rawKeyword !== "" && typeof normalizeSearchText === "function") {
            var keyword = normalizeSearchText(rawKeyword);
            var nameMatches = [];
            var aliasMatches = [];
            for (var i = 0; i < allCats.length; i++) {
                var c = allCats[i];
                var normName = normalizeSearchText(c.name);
                var normAliases = normalizeSearchText(c.aliases);
                if (String(c.id) === keyword || String(c.id + 1) === keyword || normName.indexOf(keyword) !== -1) {
                    nameMatches.push(c);
                } else if (normAliases.indexOf(keyword) !== -1) {
                    aliasMatches.push(c);
                }
            }
            list = nameMatches.concat(aliasMatches);
        } else {
            list = (currentRarity === "全部")
                ? allCats.slice()
                : allCats.filter(function(c) { return c.rarity === currentRarity; });
        }

        if (window.catFilterState.traitId !== null) {
            list = list.filter(function(c) { return catHasTargetTrait(c.id, window.catFilterState.traitId); });
        }

        if (window.catFilterState.onlyOwned) {
            list = list.filter(function(c) { return ownedSet.has(c.id); });
        }

        if (window.catFilterState.sortMode === "id-desc") {
            list = list.slice().sort(function(a, b) { return b.id - a.id; });
        } else if (window.catFilterState.sortMode === "name-asc") {
            list = list.slice().sort(function(a, b) { return a.name.localeCompare(b.name, "zh-Hant"); });
        } else {
            list = list.slice().sort(function(a, b) { return a.id - b.id; });
        }

        filteredCats = list;

        var msgDiv = document.getElementById("search-msg");
        if (msgDiv) {
            var parts = [];
            if (rawKeyword) parts.push("關鍵字「" + escapeHtml(rawKeyword) + "」");
            if (window.catFilterState.traitId !== null) {
                var tObj = CAT_TRAIT_LIST.find(function(x) { return x.id === window.catFilterState.traitId; });
                if (tObj) parts.push("針對「" + tObj.name + "」");
            }
            if (window.catFilterState.onlyOwned) parts.push("已收藏");

            if (parts.length > 0) {
                msgDiv.innerHTML = "篩選條件（" + parts.join(" + ") + "）：共 " + list.length + " 隻角色" +
                    '<button class="search-clear-btn" onclick="resetAllCatFilters()">重設篩選</button>';
            } else {
                msgDiv.innerText = "";
            }
        }

        goToCatPage(targetPage || 1, Boolean(rawKeyword), true);
    };

    window.resetAllCatFilters = function() {
        window.catFilterState.traitId = null;
        window.catFilterState.onlyOwned = false;
        window.catFilterState.sortMode = "id-asc";
        var sortEl = document.getElementById("cat-sort-select");
        if (sortEl) sortEl.value = "id-asc";
        document.querySelectorAll("#cat-trait-tabs .cat-trait-pill").forEach(function(btn) {
            btn.classList.toggle("active", btn.getAttribute("data-trait") === "all");
        });
        window.updateOwnedUI();
        if (typeof clearSearch === "function") clearSearch();
    };

    // =========================================================================
    // 6. 強化版貓咪卡片建構器（編號、收藏星號、進化預覽、稀有度標籤、屬性圖示）
    // =========================================================================
    function getRarityTagClass(rarity) {
        switch (rarity) {
            case "基本貓": return "r-basic";
            case "EX貓": return "r-ex";
            case "稀有貓": return "r-rare";
            case "激稀有貓": return "r-sr";
            case "超激稀有貓": return "r-ssr";
            case "傳說稀有貓": return "r-legend";
            default: return "r-basic";
        }
    }

    function getShortRarityLabel(rarity) {
        return String(rarity || "").replace("貓", "");
    }

    window.buildEnhancedCatCard = function(cat, isHighlight) {
        var detail = (window.CAT_UNIT_DETAILS && window.CAT_UNIT_DETAILS[cat.id]) || null;
        var card = document.createElement("div");
        var owned = ownedSet.has(cat.id);

        card.className = "cat-card" + (isHighlight ? " highlight" : "") + (owned ? " is-owned" : "");
        card.setAttribute("data-rarity", cat.rarity);
        card.setAttribute("data-aliases", cat.aliases);
        card.title = "點擊查看「" + cat.name + "」角色詳細數值";
        card.onclick = function() {
            if (typeof openUnitDetail === "function") openUnitDetail(cat.id);
        };

        // Top row: ID pill + Favorite star
        var topRow = document.createElement("div");
        topRow.className = "cat-card-top";

        var idPill = document.createElement("span");
        idPill.className = "cat-id-pill";
        var noText = (detail && detail.no) ? detail.no : String(cat.id + 1).padStart(3, "0");
        idPill.textContent = "#" + noText;

        var favBtn = document.createElement("button");
        favBtn.type = "button";
        favBtn.className = "cat-fav-btn" + (owned ? " owned" : "");
        favBtn.setAttribute("data-cat-id", cat.id);
        favBtn.textContent = owned ? "★" : "☆";
        favBtn.title = owned ? "已標記擁有（點擊取消）" : "點擊加入已擁有收藏";
        favBtn.onclick = function(e) {
            window.toggleOwnedCat(cat.id, e);
        };

        topRow.appendChild(idPill);
        topRow.appendChild(favBtn);

        // Image frame with hover evolution preview
        var frame = document.createElement("div");
        frame.className = "cat-img-frame";

        var baseSrc = cat.fallbackImg || cat.img;
        var altSrc = cat.img;
        var imgEl = document.createElement("img");
        imgEl.src = baseSrc;
        imgEl.alt = cat.name;
        imgEl.loading = "lazy";
        imgEl.onerror = function() {
            if (!this.dataset.retried) {
                this.dataset.retried = "1";
                this.src = altSrc;
            } else {
                this.style.opacity = 0.25;
            }
        };
        frame.appendChild(imgEl);

        // If 2nd/3rd form exists, preview highest form on hover!
        if (detail && detail.forms && detail.forms.length > 1) {
            var evoForm = detail.forms[detail.forms.length - 1];
            var evoSrc = evoForm.fb || evoForm.img;
            if (evoSrc && evoSrc !== baseSrc) {
                var hint = document.createElement("span");
                hint.className = "cat-evo-hint";
                hint.textContent = "進化預覽";
                frame.appendChild(hint);

                card.addEventListener("mouseenter", function() {
                    imgEl.dataset.origSrc = baseSrc;
                    imgEl.src = evoSrc;
                });
                card.addEventListener("mouseleave", function() {
                    imgEl.src = baseSrc;
                });
            }
        }

        // Name
        var nameEl = document.createElement("span");
        nameEl.className = "cat-name";
        nameEl.textContent = cat.name;

        // Meta row: rarity badge + up to 3 target trait icons
        var metaRow = document.createElement("div");
        metaRow.className = "cat-card-meta";

        var rBadge = document.createElement("span");
        rBadge.className = "cat-rarity-tag " + getRarityTagClass(cat.rarity);
        rBadge.textContent = getShortRarityLabel(cat.rarity);
        metaRow.appendChild(rBadge);

        if (detail && detail.forms && window.CAT_ICON_MAP) {
            var traitIds = [];
            detail.forms.forEach(function(f) {
                if (Array.isArray(f.trI)) {
                    f.trI.forEach(function(tid) {
                        if (traitIds.indexOf(tid) === -1 && window.CAT_ICON_MAP["tr_" + tid]) {
                            traitIds.push(tid);
                        }
                    });
                }
            });
            if (traitIds.length > 0) {
                var trWrap = document.createElement("span");
                trWrap.className = "cat-mini-traits";
                traitIds.slice(0, 3).forEach(function(tid) {
                    var ti = document.createElement("img");
                    ti.src = window.CAT_ICON_MAP["tr_" + tid];
                    ti.alt = "";
                    trWrap.appendChild(ti);
                });
                metaRow.appendChild(trWrap);
            }
        }

        card.appendChild(topRow);
        card.appendChild(frame);
        card.appendChild(nameEl);
        card.appendChild(metaRow);
        return card;
    };

    // =========================================================================
    // 7. 右側欄：每日一貓 / 隨機抽貓小卡
    // =========================================================================
    window.renderDailyCat = function(forceRandom) {
        var box = document.getElementById("daily-cat-body");
        if (!box || typeof allCats === "undefined" || !allCats.length) return;

        var idx;
        if (forceRandom) {
            idx = Math.floor(Math.random() * allCats.length);
        } else {
            var now = new Date();
            var seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
            idx = (seed * 37 + 13) % allCats.length;
        }

        var cat = allCats[idx];
        var detail = (window.CAT_UNIT_DETAILS && window.CAT_UNIT_DETAILS[cat.id]) || null;
        var desc = (detail && detail.forms && detail.forms[0] && detail.forms[0].d)
            ? detail.forms[0].d
            : "來自貓咪軍團的神祕戰士！點擊查看詳細數值與進化形態。";
        var noStr = (detail && detail.no) ? detail.no : String(cat.id + 1).padStart(3, "0");
        var imgSrc = cat.fallbackImg || cat.img;

        box.innerHTML =
            '<div class="daily-cat-box" onclick="openUnitDetail(' + cat.id + ')" title="點擊查看詳細資訊">' +
                '<div class="daily-cat-img-wrap">' +
                    '<img src="' + escapeHtml(imgSrc) + '" alt="' + escapeHtml(cat.name) + '" onerror="this.src=\'' + escapeHtml(cat.img) + '\'">' +
                '</div>' +
                '<div style="display:flex;justify-content:center;gap:6px;align-items:center;">' +
                    '<span class="cat-id-pill">#' + escapeHtml(noStr) + '</span>' +
                    '<span class="cat-rarity-tag ' + getRarityTagClass(cat.rarity) + '">' + escapeHtml(getShortRarityLabel(cat.rarity)) + '</span>' +
                '</div>' +
                '<div class="daily-cat-name">' + escapeHtml(cat.name) + '</div>' +
                '<div class="daily-cat-desc">' + escapeHtml(desc) + '</div>' +
            '</div>';
    };

    // =========================================================================
    // 8. 互動式貓咪扭蛋模擬器（嚴格區分常駐、貓咪祭限定、季節限定、合作限定與非轉蛋角色）
    // =========================================================================
    var gachaStats = { pulls: 0, food: 0, ubers: 0, legends: 0 };

    // 精準分類表（對應 allCats 0~887 編號，自動排除關卡掉落、狂亂、遠古的蛋與精靈）
    var GACHA_POOLS = {
        // 常駐稀有（25隻）
        stdRare: [
            222,223,224,225,226,227,228,229,230,231,232,233,234,
            262,263,264,265,266,273,274,305,310,320,351,358
        ],
        // 合作限定稀有
        collabRare: [
            237,238,239,251,252,253,254,255,256,257,268,271,276,277,278,279,280,281,
            283,284,285,287,288,289,290,291,292,293,294,297,298,299,300,301,302,303,
            312,314,316,317,318,319,323,324,325,326,327,329,330,331,332,333,334,335,336,
            340,344,345,347,348,349,355,356,363,367,369,370,371,372,373,375,376,377,378,
            379,383,384,391,392,395,396,397,398,404,405,406,409,410,412
        ],
        // 常駐激稀有（16隻）
        stdSR: [
            416,417,418,419,420,421,422,423,424,
            441,442,443,444,449,465,471
        ],
        // 貓咪祭 / 增援限定激稀有（會出現在特級貓咪祭）
        festSR: [
            438,439,440,450,455,456,457,479,480,481,482,483
        ],
        // 季節限定激稀有（萌萌貓系列、洗腦貓系列等）
        seasonalSR: [
            453,461,466,468,494,495,497,502,503,504,505,506,507,509,510,511,516
        ],
        // 合作限定激稀有
        collabSR: [
            425,426,436,437,445,446,447,448,451,452,454,464,467,469,470,
            472,473,474,475,476,477,484,485,486,487,488,489,492,493,496,
            498,499,500,501,508,514,515,517,518,519,520
        ],
        // 常駐一般超激（11 大常駐系列，出現於一般/特級貓咪祭/白金/傳說）
        stdUber: [
            // 不明貓一族
            521,557,558,559,560,581,656,695,736,771,808,
            // 超激動感炸彈
            522,523,524,525,526,527,552,684,752,837,
            // 戰國武神
            529,530,531,545,546,554,618,732,746,789,848,
            // 銀河美少女
            532,533,541,542,543,555,623,673,733,744,780,855,
            // 超破壞大帝龍皇
            534,535,536,537,538,562,643,675,734,749,794,851,
            // 超古代勇者
            547,548,549,550,551,571,609,685,739,763,800,861,
            // 黑暗英雄
            568,569,570,572,577,588,654,689,740,765,803,836,
            // 究極降臨巨神宙斯
            585,586,587,591,592,607,658,690,742,777,825,
            // 革命軍隊鋼鐵戰魂
            603,604,605,625,651,720,738,755,773,818,
            // 絕命美少女怪物萌娘隊
            614,615,616,626,627,674,727,758,778,832,
            // 大精靈元素小精靈
            628,629,630,645,706,737,747,774,828,858
        ],
        // 特選 / 貓咪祭限定超激（出現於特級貓咪祭＆白金/傳說券，不出現在一般常駐）
        festUber: [
            // 藍眼 & 黑眼貓咪祭限定
            589,608,613,638,639,660,687,694,716,728,762,767,807,812,838,849,865,
            // 屬性特選 (Busters) & 貓咪祭限定角
            595,596,644,655,668,702,729,731,760,792,810,824
        ],
        // 季節限定超激（聖誕、盛夏、萬聖、情人節、復活節、婚禮等）
        seasonalUber: [
            578,579,582,583,584,593,594,602,606,611,612,624,657,659,672,
            686,704,705,707,715,717,718,721,730,743,745,750,751,759,761,
            764,766,770,772,783,791,793,802,805,811,830,852,856,857
        ],
        // 合作限定超激（EVA、Fate、小圓、街霸、初音、鬼滅、刃牙、索尼克、神劍、亂馬、梅露可、消滅都市、合金彈頭、飛踢公主、聖魔大戰等）
        collabUber: [
            528,539,540,544,553,556,561,563,564,565,566,567,573,574,575,576,
            580,590,597,598,599,600,601,610,617,619,620,621,622,631,632,633,
            634,635,636,637,640,641,642,646,647,648,649,650,652,653,661,662,
            663,664,665,666,667,669,670,671,676,677,678,679,680,681,682,683,
            688,691,692,693,696,697,698,699,700,701,703,708,709,710,711,712,
            713,714,719,722,723,724,725,726,735,753,754,756,757,768,769,775,
            776,785,786,787,788,796,806,813,814,815,816,817,820,821,822,823,
            827,834,835,841,842,843,844,845,846,847,853,854,862,863,864
        ],
        // 常駐傳說稀有（11 大常駐系列 + 貓咪王子）
        stdLegend: [867,868,869,870,871,872,873,875,876,877,879,880],
        // 貓咪祭限定傳說稀有（伊邪那岐、伊邪那美）
        festLegend: [881,883],
        // 合作限定傳說稀有（暗黑宙斯、豪鬼、月影少年薰、比古清十郎）
        collabLegend: [874,878,885,887]
    };

    function idsToCats(idList) {
        if (typeof allCats === "undefined" || !allCats.length) return [];
        var set = new Set(idList);
        return allCats.filter(function(c) {
            return set.has(c.id) && c.name.indexOf("的精靈") === -1;
        });
    }

    function getPoolConfig(poolKey) {
        var stdRare = idsToCats(GACHA_POOLS.stdRare);
        var collabRare = idsToCats(GACHA_POOLS.collabRare);
        var stdSR = idsToCats(GACHA_POOLS.stdSR);
        var festSR = idsToCats(GACHA_POOLS.festSR);
        var seasonalSR = idsToCats(GACHA_POOLS.seasonalSR);
        var collabSR = idsToCats(GACHA_POOLS.collabSR);
        var stdUber = idsToCats(GACHA_POOLS.stdUber);
        var festUber = idsToCats(GACHA_POOLS.festUber);
        var seasonalUber = idsToCats(GACHA_POOLS.seasonalUber);
        var collabUber = idsToCats(GACHA_POOLS.collabUber);
        var stdLegend = idsToCats(GACHA_POOLS.stdLegend);
        var festLegend = idsToCats(GACHA_POOLS.festLegend);
        var collabLegend = idsToCats(GACHA_POOLS.collabLegend);

        if (poolKey === "normal") {
            return {
                rares: stdRare,
                srs: stdSR,
                ubers: stdUber,
                legends: stdLegend,
                rateLegend: 0.003,
                rateUber: 0.05,
                rateSR: 0.25,
                allowGuaranteed: true,
                note: "📦 一般常駐卡池：收錄常駐 11 大系列超激 " + stdUber.length + " 隻、常駐傳說 " + stdLegend.length + " 隻（不含合作、季節與貓咪祭限定角色）"
            };
        }
        if (poolKey === "platinum") {
            var platUbers = stdUber.concat(festUber);
            return {
                rares: [],
                srs: [],
                ubers: platUbers,
                legends: [],
                rateLegend: 0,
                rateUber: 1.0,
                rateSR: 0,
                allowGuaranteed: false,
                note: "🎫 白金券轉蛋：100% 必中超激稀有（常駐 " + stdUber.length + " 隻 + 貓咪祭/特選限定 " + festUber.length + " 隻，絕不含合作與季節角色）"
            };
        }
        if (poolKey === "legend_ticket") {
            var ltUbers = stdUber.concat(festUber);
            var ltLegends = stdLegend.concat(festLegend);
            return {
                rares: [],
                srs: [],
                ubers: ltUbers,
                legends: ltLegends,
                rateLegend: 0.05,
                rateUber: 0.95,
                rateSR: 0,
                allowGuaranteed: false,
                note: "🌈 傳說券轉蛋：95% 超激 / 5% 傳說稀有（常駐＋祭典超激 " + ltUbers.length + " 隻、傳說 " + ltLegends.length + " 隻，不含合作與季節角色）"
            };
        }
        if (poolKey === "collab") {
            return {
                rares: collabRare.concat(stdRare),
                srs: collabSR.concat(stdSR),
                ubers: collabUber,
                legends: collabLegend,
                rateLegend: 0.003,
                rateUber: 0.05,
                rateSR: 0.25,
                allowGuaranteed: true,
                note: "🤝 合作限定卡池：獨立收錄合作稀有 " + collabRare.length + " 隻、合作激稀有 " + collabSR.length + " 隻、合作超激 " + collabUber.length + " 隻、合作傳說 " + collabLegend.length + " 隻（EVA/Fate/鬼滅/刃牙/街霸/小圓/索尼克/神劍等）"
            };
        }
        if (poolKey === "seasonal") {
            return {
                rares: stdRare,
                srs: seasonalSR.concat(stdSR),
                ubers: seasonalUber,
                legends: [],
                rateLegend: 0,
                rateUber: 0.05,
                rateSR: 0.25,
                allowGuaranteed: true,
                note: "🎃 季節限定卡池：獨立收錄季節限定激稀有 " + seasonalSR.length + " 隻（含洗腦貓/季節萌萌貓）、季節限定超激 " + seasonalUber.length + " 隻（泳裝/聖誕/萬聖/情人節/復活節/婚禮）"
            };
        }
        // 預設：特級貓咪祭 (superfest)
        var sfUbers = stdUber.concat(festUber);
        return {
            rares: stdRare,
            srs: stdSR.concat(festSR),
            ubers: sfUbers,
            legends: festLegend,
            rateLegend: 0.003,
            rateUber: 0.10,
            rateSR: 0.25,
            allowGuaranteed: true,
            note: "🌟 特級貓咪祭：超激機率 10%！收錄常駐超激 " + stdUber.length + " 隻 + 貓咪祭限定 " + festUber.length + " 隻 + 祭典傳說 " + festLegend.length + " 隻（伊邪那岐/伊邪那美），已排除所有合作與季節角色"
        };
    }

    window.getCatPoolBadge = function(catId) {
        if (GACHA_POOLS.collabRare.indexOf(catId) !== -1 ||
            GACHA_POOLS.collabSR.indexOf(catId) !== -1 ||
            GACHA_POOLS.collabUber.indexOf(catId) !== -1 ||
            GACHA_POOLS.collabLegend.indexOf(catId) !== -1) {
            return { text: "合作", cls: "pool-tag-collab" };
        }
        if (GACHA_POOLS.festUber.indexOf(catId) !== -1 ||
            GACHA_POOLS.festLegend.indexOf(catId) !== -1 ||
            GACHA_POOLS.festSR.indexOf(catId) !== -1) {
            return { text: "祭典限定", cls: "pool-tag-fest" };
        }
        if (GACHA_POOLS.seasonalUber.indexOf(catId) !== -1 ||
            GACHA_POOLS.seasonalSR.indexOf(catId) !== -1) {
            return { text: "季節", cls: "pool-tag-seasonal" };
        }
        return null;
    };

    window.onGachaPoolChange = function() {
        var poolEl = document.getElementById("gacha-pool-select");
        var poolKey = poolEl ? poolEl.value : "superfest";
        var cfg = getPoolConfig(poolKey);
        var noteEl = document.getElementById("gacha-pool-note");
        if (noteEl) noteEl.textContent = cfg.note;

        var guarChk = document.getElementById("gacha-guaranteed-chk");
        if (guarChk) {
            guarChk.disabled = !cfg.allowGuaranteed;
            if (!cfg.allowGuaranteed) guarChk.checked = false;
        }
    };

    function pickRandomFrom(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function updateGachaStatsUI() {
        var elP = document.getElementById("gacha-stat-pulls");
        var elF = document.getElementById("gacha-stat-food");
        var elU = document.getElementById("gacha-stat-ubers");
        if (elP) elP.textContent = gachaStats.pulls;
        if (elF) elF.textContent = gachaStats.food.toLocaleString();
        if (elU) elU.textContent = gachaStats.ubers + (gachaStats.legends > 0 ? " (含傳說 " + gachaStats.legends + ")" : "");
    }

    window.runGachaSim = function(count) {
        if (typeof allCats === "undefined" || !allCats.length) return;

        var poolEl = document.getElementById("gacha-pool-select");
        var poolKey = poolEl ? poolEl.value : "superfest";
        var cfg = getPoolConfig(poolKey);
        var guarEl = document.getElementById("gacha-guaranteed-chk");
        var guaranteed = cfg.allowGuaranteed && guarEl ? guarEl.checked : false;

        var results = [];
        for (var i = 0; i < count; i++) {
            var pulled;
            if (count === 11 && i === 10 && guaranteed && cfg.ubers.length > 0) {
                pulled = pickRandomFrom(cfg.ubers);
            } else {
                var r = Math.random();
                if (cfg.legends.length > 0 && r < cfg.rateLegend) {
                    pulled = pickRandomFrom(cfg.legends);
                } else if (cfg.ubers.length > 0 && r < cfg.rateLegend + cfg.rateUber) {
                    pulled = pickRandomFrom(cfg.ubers);
                } else if (cfg.srs.length > 0 && r < cfg.rateLegend + cfg.rateUber + cfg.rateSR) {
                    pulled = pickRandomFrom(cfg.srs);
                } else if (cfg.rares.length > 0) {
                    pulled = pickRandomFrom(cfg.rares);
                } else {
                    pulled = pickRandomFrom(cfg.ubers);
                }
            }
            results.push(pulled);
            gachaStats.pulls += 1;
            if (pulled.rarity === "超激稀有貓") gachaStats.ubers += 1;
            if (pulled.rarity === "傳說稀有貓") { gachaStats.ubers += 1; gachaStats.legends += 1; }
        }

        if (poolKey !== "platinum" && poolKey !== "legend_ticket") {
            gachaStats.food += (count === 11 ? 1500 : 150);
        }
        updateGachaStatsUI();

        var grid = document.getElementById("gacha-results-grid");
        if (!grid) return;

        var html = "";
        results.forEach(function(cat, idx) {
            var cls = "gacha-pull-card";
            if (cat.rarity === "激稀有貓") cls += " pull-sr";
            else if (cat.rarity === "超激稀有貓") cls += " pull-ssr";
            else if (cat.rarity === "傳說稀有貓") cls += " pull-legend";

            var imgSrc = cat.fallbackImg || cat.img;
            var poolBadge = window.getCatPoolBadge(cat.id);
            var extraTagHtml = poolBadge
                ? ' <span class="gacha-pool-badge ' + poolBadge.cls + '">' + poolBadge.text + '</span>'
                : '';

            html += '<div class="' + cls + '" style="animation-delay:' + (idx * 45) + 'ms" onclick="openUnitDetail(' + cat.id + ')" title="點擊查看角色數值">' +
                '<div class="gacha-pull-tags">' +
                    '<span class="cat-rarity-tag ' + getRarityTagClass(cat.rarity) + '">' + escapeHtml(getShortRarityLabel(cat.rarity)) + '</span>' +
                    extraTagHtml +
                '</div>' +
                '<img src="' + escapeHtml(imgSrc) + '" alt="' + escapeHtml(cat.name) + '" onerror="this.src=\'' + escapeHtml(cat.img) + '\'">' +
                '<div class="gacha-pull-name">' + escapeHtml(cat.name) + '</div>' +
            '</div>';
        });
        grid.innerHTML = html;
    };

    window.resetGachaSim = function() {
        gachaStats = { pulls: 0, food: 0, ubers: 0, legends: 0 };
        updateGachaStatsUI();
        var grid = document.getElementById("gacha-results-grid");
        if (grid) {
            grid.innerHTML = '<div class="gacha-placeholder">🎰 點擊上方「單抽」或「11連抽」試試手氣！抽中角色可直接點擊查看詳細數值</div>';
        }
    };

    // =========================================================================
    // 9. 初始化（於 DOMContentLoaded 執行）
    // =========================================================================
    window.addEventListener("DOMContentLoaded", function() {
        applyTheme(getSavedTheme());
        loadOwnedCats();
        initCatTraitFilter();
        initBannerCarousel();
        window.updateOwnedUI();
        window.renderDailyCat(false);
        updateGachaStatsUI();
        window.onGachaPoolChange();

        // 更新站點統計數字
        var elCats = document.getElementById("stat-cats-total");
        var elEnemies = document.getElementById("stat-enemies-total");
        if (elCats && typeof allCats !== "undefined") elCats.textContent = allCats.length;
        if (elEnemies && typeof allEnemies !== "undefined") elEnemies.textContent = allEnemies.length;

        if (typeof currentSection !== "undefined") {
            window.updateNavActiveState(currentSection);
        }

        initCatParadeMarquee();
    });

    // =========================================================================
    // 10. 官方風格貓咪大戰爭角色跑馬燈（多幀走路精靈動畫：頂部行進列 + 全頁底部橫越）
    // =========================================================================
    function initCatParadeMarquee() {
        var paradeCast = [
            { id: 0,   name: "貓咪",           img: "跑馬燈角色/anim_0_cat.png",         frames: 17, cw: 82,  ch: 90,  h: 46, dur: 0.68 },
            { id: 1,   name: "坦克貓",         img: "跑馬燈角色/anim_1_tank.png",        frames: 17, cw: 88,  ch: 156, h: 64, dur: 0.72 },
            { id: 2,   name: "戰鬥貓",         img: "跑馬燈角色/anim_2_axe.png",         frames: 17, cw: 137, ch: 107, h: 54, dur: 0.68 },
            { id: 4,   name: "牛貓",           img: "跑馬燈角色/anim_4_cow.png",         frames: 17, cw: 147, ch: 146, h: 62, dur: 0.46 },
            { id: 3,   name: "噁心貓",         img: "跑馬燈角色/anim_3_gross.png",       frames: 13, cw: 83,  ch: 180, h: 82, dur: 0.65 },
            { id: 428, name: "大狂亂橡皮貓",   img: "跑馬燈角色/anim_92_meraser.png",    frames: 17, cw: 107, ch: 154, h: 66, dur: 0.68 },
            { id: 550, name: "斗笠地藏",       img: "跑馬燈角色/anim_137_jizo.png",      frames: 13, cw: 102, ch: 135, h: 60, dur: 0.65 },
            { id: 26,  name: "覺醒姆特貓",     img: "跑馬燈角色/anim_25_bahamut.png",    frames: 19, cw: 204, ch: 180, h: 84, dur: 0.88 },
            { id: 694, name: "漆黑魔女凱斯莉", img: "跑馬燈角色/anim_543_dark_kasli.png", frames: 18, cw: 151, ch: 180, h: 82, dur: 0.90 },
            { id: 687, name: "祝祭聖女凱斯莉", img: "跑馬燈角色/anim_529_white_kasli.png",frames: 18, cw: 128, ch: 180, h: 78, dur: 0.90 },
            { id: 613, name: "皇獸黑暗牙王",   img: "跑馬燈角色/anim_333_shadow_gao.png", frames: 18, cw: 232, ch: 180, h: 80, dur: 0.78 },
            { id: 608, name: "白無垢御靈",     img: "跑馬燈角色/anim_318_mitama.png",     frames: 18, cw: 275, ch: 180, h: 78, dur: 0.90 },
            { id: 762, name: "天命之王佛諾",   img: "跑馬燈角色/anim_690_phonoa.png",     frames: 18, cw: 123, ch: 180, h: 80, dur: 0.90 }
        ];

        function buildUnitHtml(u, dispH, delay) {
            var dispW = Math.max(1, Math.round(dispH * (u.cw / u.ch)));
            var sheetW = dispW * u.frames;
            return '<div class="cat-parade-unit" onclick="if(typeof openUnitDetail===\'function\') openUnitDetail(' + u.id + ')" title="點擊查看「' + u.name + '」">' +
                '<span class="cat-parade-label">' + u.name + '</span>' +
                '<span class="cat-sprite-viewport" style="width:' + dispW + 'px;height:' + dispH + 'px">' +
                    '<img class="cat-sprite-sheet" src="' + u.img + '" alt="' + u.name + '" style="width:' + sheetW + 'px;height:' + dispH + 'px;animation:cat-sheet-step ' + u.dur + 's steps(' + u.frames + ', end) ' + delay + ' infinite">' +
                '</span>' +
            '</div>';
        }

        function buildGroupHtml(items, scaleFactor) {
            var scale = scaleFactor || 1;
            return '<div class="cat-parade-group">' + items.map(function(u, idx) {
                var dispH = Math.max(24, Math.round(u.h * scale));
                var delay = "-" + ((idx * 0.17) % u.dur).toFixed(2) + "s";
                return buildUnitHtml(u, dispH, delay);
            }).join("") + '</div>';
        }

        var topStrip = document.getElementById("cat-parade-strip");
        if (topStrip) {
            var gHtml = buildGroupHtml(paradeCast, 1);
            var track = document.createElement("div");
            track.className = "cat-parade-track";
            track.innerHTML = gHtml;
            topStrip.innerHTML = "";
            topStrip.appendChild(track);
            var singleW = track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width : 0;
            var stripW = topStrip.clientWidth || 1560;
            // 確保半組寬度永遠大於容器寬度，-50% 循環時右側絕不出現空白斷層
            var perHalf = singleW > 0 ? Math.max(2, Math.ceil((stripW + 120) / singleW)) : 2;
            var totalCopies = perHalf * 2;
            track.innerHTML = new Array(totalCopies + 1).join(gHtml);
            if (singleW > 0) {
                var halfW = singleW * perHalf;
                track.style.animationDuration = Math.max(24, Math.round(halfW / 44)) + "s";
            }
        }

        if (!document.getElementById("cat-world-runner")) {
            var runner = document.createElement("div");
            runner.id = "cat-world-runner";
            runner.className = "cat-world-runner";

            // 僅兩隻角色跨頁底行進：一隻快速奔跑、一隻悠閒慢走，每次跑出左側後輪替下一位角色
            var fastPool = [
                { unit: paradeCast[3], h: 108 }, // 牛貓（快跑衝刺）
                { unit: paradeCast[7], h: 132 }, // 覺醒姆特貓
                { unit: paradeCast[10], h: 126 } // 皇獸黑暗牙王
            ];
            var slowPool = [
                { unit: paradeCast[8], h: 136 }, // 漆黑魔女凱斯莉
                { unit: paradeCast[4], h: 128 }, // 噁心貓
                { unit: paradeCast[12], h: 134 }, // 天命之王佛諾
                { unit: paradeCast[1], h: 112 }  // 坦克貓
            ];

            function mountSoloLane(cls, pool) {
                var idx = 0;
                var lane = document.createElement("div");
                lane.className = "cat-world-solo " + cls;
                function renderCurrent() {
                    var item = pool[idx % pool.length];
                    lane.innerHTML = buildUnitHtml(item.unit, item.h, "0s");
                }
                renderCurrent();
                lane.addEventListener("animationiteration", function(e) {
                    if (e.target !== lane || e.animationName !== "cat-cross-screen") return;
                    idx = (idx + 1) % pool.length;
                    renderCurrent();
                });
                runner.appendChild(lane);
            }

            mountSoloLane("is-fast", fastPool);
            mountSoloLane("is-slow", slowPool);
            document.body.appendChild(runner);
        }
    }
})();
