(() => {
    //if (window.CLIENT.name !== 'Deenya') {
    //    return
    //}



    const API_ORIGIN = 'https://linkprewievservice-zirchik.onrender.com';
    const API_BASE = `${API_ORIGIN}/api/parse?url=`;
    const STYLE_URL = `${API_ORIGIN}/stylesheets/linkPreviewCardStyle.css`;
    const linkRegex = /(https?:\/\/[^\s]+)/i;
    const cache = new Map();
    const DESC_COLLAPSED_LIMIT = 200;
    const DESC_EXPANDED_LIMIT = 1000;

    // === STYLE LOADER ===
    function loadStyles() {
        const STYLE_ID = 'link-preview-card-style';
        if (document.getElementById(STYLE_ID) || document.querySelector(`link[href*="linkPreviewCardStyle.css"]`)) {
            return;
        }

        const link = document.createElement('link');
        link.id = STYLE_ID;
        link.rel = 'stylesheet';
        link.type = 'text/css';
        link.href = STYLE_URL;
        (document.head || document.documentElement).appendChild(link);
        debug('info', '🎨 Stylesheet requested:', STYLE_URL);
    }

    // === DEBUG SYSTEM ===
    const DEBUG_LEVELS = ['error', 'warn', 'info', 'verbose'];
    const DEBUG_ENABLED = true; // ← можно выключить глобально

    function debug(level, message, ...data) {
        if (!DEBUG_ENABLED) return;
        const index = DEBUG_LEVELS.indexOf(level);
        if (index === -1) level = 'verbose';

        const prefix = `[linkPreview:${level.toUpperCase()}]`;
        const color =
            level === 'error' ? 'color:red' :
                level === 'warn'  ? 'color:orange' :
                    level === 'info'  ? 'color:lightblue' :
                        'color:gray';

        if (data.length) console.log(`%c${prefix}`, color, message, ...data);
        else console.log(`%c${prefix}`, color, message);
    }

    debug('info', '🚀 Module initialized for CyTube');

    // === 1. Process existing messages ===
    function processExistingMessages() {
        debug('info', '🔎 Scanning existing messages...');
        document.querySelectorAll('#messagebuffer > div').forEach(msgElem => {
            const text = msgElem.textContent;
            const url = text.match(linkRegex);
            if (url) {
                debug('verbose', '🆕 Found existing message with link:', url[1]);
                handleLinkPreview(msgElem, url[1]);
            }
        });
    }

    // === 2. Observe new messages ===
    const observer = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(msgElem => {
                if (msgElem.nodeType !== Node.ELEMENT_NODE) return;
                const text = msgElem.textContent;
                const url = text.match(linkRegex);
                if (url) {
                    debug('info', '🆕 New message with link detected:', url[1]);
                    handleLinkPreview(msgElem, url[1]);
                }
            });
        });
    });

    // === 3. Handle link ===
    async function handleLinkPreview(msgElem, url) {
        const start = performance.now();
        debug('verbose', `▶ Processing link: ${url}`);

        if (!msgElem || !url) {
            debug('warn', '⚠ handleLinkPreview called without msgElem or url');
            return;
        }

        if (cache.has(url)) {
            debug('info', `💾 Using cache for ${url}`);
            addLinkPreviewToChat(msgElem, cache.get(url), url);
            return;
        }

        let resp;
        try {
            const endpoint = `${API_BASE}${encodeURIComponent(url)}`;
            debug('verbose', '🌐 Fetching from API:', endpoint);

            resp = await fetch(endpoint);

            if (!resp.ok) {
                const text = await resp.text();
                debug('error', `❌ HTTP ${resp.status}`, text);
                return;
            }

            const meta = await resp.json();
            if (!meta) {
                debug('warn', '⚠ Empty JSON response');
                return;
            }

            debug('verbose', '📦 Metadata received:', meta);

            if (!meta.title) {
                debug('warn', '⚠ No meta.title — skipping preview generation');
                return;
            }

            cache.set(url, meta);
            debug('info', `💾 Cached (${cache.size} entries)`);

            addLinkPreviewToChat(msgElem, meta, url);

        } catch (err) {
            debug('error', '💥 Error during fetch/parse:', err);
        } finally {
            const duration = (performance.now() - start).toFixed(1);
            debug('info', `🕓 Processing finished in ${duration}ms`);
        }
    }

    // === 4. Create preview card ===
    function addLinkPreviewToChat(msgElem, meta, url) {
        if (!msgElem) {
            debug('warn', '⚠ msgElem missing, skipping card insert');
            return;
        }

        const chat = document.getElementById("messagebuffer");

        // Проверяем, находится ли пользователь внизу чата
        let isAtBottom = false;

        if (chat) {
            isAtBottom = chat.scrollTop + chat.clientHeight >= chat.scrollHeight - 10;
        }

        if (msgElem.querySelector('.link-preview')) {
            debug('verbose', 'ℹ Preview card already exists, skipping');
            return;
        }

        debug('verbose', '🧩 Building preview card...');

        const card = document.createElement('div');
        card.className = 'link-preview';

        // Main card content is a single link; the description toggle stays outside it.
        const cardLink = document.createElement('a');
        cardLink.className = 'link-preview-link';
        cardLink.href = url;
        cardLink.target = '_blank';
        cardLink.rel = 'noopener noreferrer';

        const imageType = meta.imageType || (
            meta.image ? (
                /(\.ico|\/favicon)/i.test(meta.image) ? 'favicon' : 'poster'
            ) : null
        );

        if (meta.image && imageType === 'poster') {
            const wrapper = document.createElement('div');
            wrapper.className = 'link-preview-image-wrapper';

            const imgBlur = document.createElement('img');
            imgBlur.className = 'link-preview-image-blur';
            imgBlur.src = meta.image;
            imgBlur.alt = '';
            imgBlur.setAttribute('aria-hidden', 'true');
            wrapper.appendChild(imgBlur);

            const img = document.createElement('img');
            img.className = 'link-preview-image';
            img.src = meta.image;
            img.alt = meta.title || '';
            wrapper.appendChild(img);

            cardLink.appendChild(wrapper);
        } else if (!meta.image) {
            debug('warn', '⚠ meta.image missing');
        }

        const body = document.createElement('div');
        body.className = 'link-preview-body';

        let contentContainer = body;

        // Если это логотип — создаем боковую мини-аватарку (40x40)
        if (meta.image && imageType === 'logo') {
            body.classList.add('has-logo');

            const logoWrapper = document.createElement('div');
            logoWrapper.className = 'link-preview-logo-wrapper';

            const logoImg = document.createElement('img');
            logoImg.className = 'link-preview-logo';
            logoImg.src = meta.image;
            logoImg.alt = '';
            logoWrapper.appendChild(logoImg);
            body.appendChild(logoWrapper);

            contentContainer = document.createElement('div');
            contentContainer.className = 'link-preview-content';
            body.appendChild(contentContainer);
        }

        const title = document.createElement('div');
        title.className = 'link-preview-title';

        // Если это favicon — встраиваем инлайн перед заголовком
        if (meta.image && imageType === 'favicon') {
            const favImg = document.createElement('img');
            favImg.className = 'link-preview-favicon';
            favImg.src = meta.image;
            favImg.alt = '';
            favImg.setAttribute('aria-hidden', 'true');
            title.appendChild(favImg);
        }

        const titleText = document.createElement('span');
        titleText.textContent = meta.title || '[No title]';
        title.appendChild(titleText);
        contentContainer.appendChild(title);

        let toggleBtn = null;
        if (meta.description) {
            const rawDesc = String(meta.description).trim();
            const desc = document.createElement('div');
            desc.className = 'link-preview-description';

            if (rawDesc.length > DESC_COLLAPSED_LIMIT) {
                const collapsedText = rawDesc.slice(0, DESC_COLLAPSED_LIMIT) + '...';
                const expandedText = rawDesc.length > DESC_EXPANDED_LIMIT
                    ? rawDesc.slice(0, DESC_EXPANDED_LIMIT) + '...'
                    : rawDesc;

                let isExpanded = false;
                desc.textContent = collapsedText;
                contentContainer.appendChild(desc);

                toggleBtn = document.createElement('div');
                toggleBtn.className = 'link-preview-toggle';
                toggleBtn.setAttribute('role', 'button');
                toggleBtn.setAttribute('tabindex', '0');
                toggleBtn.title = 'Развернуть описание';
                toggleBtn.setAttribute('aria-label', 'Развернуть описание');

                const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                arrow.setAttribute('class', 'link-preview-arrow');
                arrow.setAttribute('viewBox', '0 0 24 24');

                const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
                polyline.setAttribute('points', '6 9 12 15 18 9');
                arrow.appendChild(polyline);
                toggleBtn.appendChild(arrow);

                const toggleExpand = (e) => {
                    if (e) e.stopPropagation();
                    isExpanded = !isExpanded;
                    desc.textContent = isExpanded ? expandedText : collapsedText;
                    toggleBtn.classList.toggle('expanded', isExpanded);
                    toggleBtn.title = isExpanded ? 'Свернуть описание' : 'Развернуть описание';
                    toggleBtn.setAttribute('aria-label', isExpanded ? 'Свернуть описание' : 'Развернуть описание');
                };

                toggleBtn.addEventListener('click', toggleExpand);
                toggleBtn.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleExpand(e);
                    }
                });
            } else {
                desc.textContent = rawDesc;
                contentContainer.appendChild(desc);
            }
        } else {
            debug('warn', '⚠ meta.description missing');
        }

        cardLink.appendChild(body);
        card.appendChild(cardLink);
        if (toggleBtn) {
            card.appendChild(toggleBtn);
        }
        msgElem.appendChild(card);

        // Если пользователь был внизу чата - немного прокручиваем вниз
        if (isAtBottom) {
            requestAnimationFrame(() => {
                chat.scrollBy({
                    top: 154,
                    behavior: "smooth"
                });
            });
        }

        requestAnimationFrame(() => {
            card.classList.add('link-preview-visible');
        });

        debug('info', `✅ Preview card inserted successfully into ${msgElem}`);
    }

    // === 5. Init ===
    loadStyles();
    const msgBuffer = document.getElementById('messagebuffer');
    if (msgBuffer) {
        observer.observe(msgBuffer, { childList: true });
        processExistingMessages();
    } else {
        debug('error', '❌ #messagebuffer not found — module inactive');
    }
})();
