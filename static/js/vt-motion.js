/* ═══════════════════════════════════════════════════════════════════════
   VietTranslate — Motion & interaction layer (vanilla, no dependencies)
   · Scroll reveal (IntersectionObserver)
   · Sticky header shrink
   · Floating pill-nav sliding indicator
   · Fan-shaped 3D coverflow carousel  [data-vt-fan]
   · Stacked card carousel             [data-vt-stack]
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';

    var doc = document.documentElement;
    doc.classList.add('vt-js');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function onReady(fn) {
        if (document.readyState !== 'loading') fn();
        else document.addEventListener('DOMContentLoaded', fn);
    }

    /* ── Scroll reveal ─────────────────────────────────────────────── */
  
  /* App nav dropdowns: click/keyboard toggle, close on outside click & Escape */
  function initAppNav() {
    var nav = document.querySelector('[data-appnav]');
    if (!nav) return;
    var items = nav.querySelectorAll('.vt-appnav__item.has-menu');
    function closeAll(except) {
      items.forEach(function (li) {
        if (li === except) return;
        li.classList.remove('is-open');
        var b = li.querySelector('[data-appnav-toggle]'); if (b) b.setAttribute('aria-expanded', 'false');
      });
    }
    items.forEach(function (li) {
      var btn = li.querySelector('[data-appnav-toggle]');
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var open = !li.classList.contains('is-open');
        closeAll(li);
        li.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && e.detail === 0) { var first = li.querySelector('.vt-appnav__sub'); if (first) first.focus(); }
      });
      li.addEventListener('keydown', function (e) {
        var links = Array.prototype.slice.call(li.querySelectorAll('.vt-appnav__sub'));
        var i = links.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); (links[i + 1] || links[0]).focus(); li.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
        else if (e.key === 'ArrowUp' && i > -1) { e.preventDefault(); (links[i - 1] || links[links.length - 1]).focus(); }
        else if (e.key === 'Escape') { closeAll(); btn.focus(); }
      });
      li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) { li.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); } });
    });
    document.addEventListener('click', function (e) { if (!nav.contains(e.target)) closeAll(); });
    /* Chỉ báo đen trượt theo mục đang rê/đang mở, về mục hiện tại khi rời */
    var list = nav.querySelector('.vt-appnav__list');
    var ind = nav.querySelector('.vt-appnav__indicator');
    if (list && ind) {
      nav.classList.add('has-indicator');
      var links = Array.prototype.slice.call(nav.querySelectorAll('.vt-appnav__link'));
      var current = nav.querySelector('.vt-appnav__link.is-active');
      var moveTo = function (link) {
        links.forEach(function (l) { l.classList.toggle('is-hot', l === link); });
        if (!link) { ind.classList.remove('is-ready'); return; }
        var first = !ind.classList.contains('is-ready');
        if (first) ind.style.transition = 'none';
        var lr = list.getBoundingClientRect(), r = link.getBoundingClientRect();
        ind.style.width = r.width + 'px';
        ind.style.transform = 'translateX(' + (r.left - lr.left) + 'px)';
        ind.classList.add('is-ready');
        if (first) { void ind.offsetWidth; ind.style.transition = ''; }
      };
      var rest = function () { var open = nav.querySelector('.vt-appnav__item.is-open .vt-appnav__link'); moveTo(open || current); };
      links.forEach(function (l) {
        l.closest('.vt-appnav__item').addEventListener('mouseenter', function () { moveTo(l); });
        l.addEventListener('focus', function () { moveTo(l); });
      });
      list.addEventListener('mouseleave', rest);
      nav.addEventListener('focusout', function () { setTimeout(function () { if (!nav.contains(document.activeElement)) rest(); }, 0); });
      document.addEventListener('click', function () { setTimeout(rest, 0); });
      window.addEventListener('resize', rest);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(rest);
      if ('ResizeObserver' in window) new ResizeObserver(rest).observe(list);
      rest();
    }
  }


  /* Giữ cụm từ tiếng Việt có nghĩa trên cùng một dòng (thay khoảng trắng bằng NBSP) */
  var VT_PHRASES = ['phiên dịch viên', 'Phiên dịch viên', 'Phiên Dịch Viên', 'khách thuê', 'Khách thuê', 'Khách Thuê', 'khách hàng', 'Khách hàng',
    'xác minh', 'Xác minh', 'định danh', 'thanh toán', 'Thanh toán', 'hợp đồng', 'Hợp đồng', 'ngôn ngữ', 'Ngôn ngữ', 'Ngôn Ngữ',
    'hồ sơ', 'Hồ sơ', 'Hồ Sơ', 'công việc', 'Công việc', 'dự án', 'Dự án', 'yêu cầu', 'Yêu cầu', 'tin nhắn', 'thông báo', 'cơ hội', 'Cơ Hội',
    'chứng chỉ', 'ngân sách', 'Ngân sách', 'bảo mật', 'Escrow toàn diện', 'đánh giá', 'tài khoản', 'Tài khoản', 'thu nhập', 'Thu nhập'];
  var VT_RE = new RegExp('(' + VT_PHRASES.map(function (w) { return w.replace(/ /g, ' +'); }).join('|') + ')', 'g');
  function keepPhrases(root) {
    var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode && n.parentNode.nodeName;
        if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA' || p === 'INPUT' || p === 'OPTION') return NodeFilter.FILTER_REJECT;
        VT_RE.lastIndex = 0; return VT_RE.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (t) { VT_RE.lastIndex = 0; t.nodeValue = t.nodeValue.replace(VT_RE, function (m) { return m.replace(/ +/g, '\u00A0'); }); });
  }


  /* Tự gắn thanh cuộn mờ cho danh sách quá dài trong thẻ (kể cả nội dung nạp động) */
  function initAutoScroll() {
    var LIMIT = 440;
    var SKIP = 'header, footer, nav, #mobile-nav, [role="dialog"], [role="menu"], .vt-fan, .vt-stack, .vt-scroll, table, form';
    function onScroll(e) { var el = e.currentTarget; el.classList.toggle('is-end', el.scrollTop + el.clientHeight >= el.scrollHeight - 4); }
    function apply() {
      var main = document.querySelector('main'); if (!main) return;
      main.querySelectorAll('ul, ol, [id$="-list"], [id$="activity"], [id$="notifications"]').forEach(function (el) {
        if (el.closest(SKIP) || el.parentElement.closest('.vt-scroll')) return;
        if (el.scrollHeight <= LIMIT + 60) return;
        var card = el.closest('[class*="rounded"]');
        if (!card || card === el || card.offsetHeight > window.innerHeight * 3) return;
        el.classList.add('vt-scroll'); el.tabIndex = el.tabIndex < 0 ? 0 : el.tabIndex;
        el.addEventListener('scroll', onScroll, { passive: true });
      });
    }
    var t; function later() { clearTimeout(t); t = setTimeout(apply, 150); }
    apply();
    var main = document.querySelector('main');
    if (main && 'MutationObserver' in window) new MutationObserver(later).observe(main, { childList: true, subtree: true });
    window.addEventListener('load', later);
  }

  function initReveal() {
        var items = document.querySelectorAll('[data-reveal]');
        if (!items.length) return;
        if (reduceMotion || !('IntersectionObserver' in window)) {
            items.forEach(function (el) { el.classList.add('is-visible'); });
            return;
        }
        // stagger children of [data-reveal-stagger]
        document.querySelectorAll('[data-reveal-stagger]').forEach(function (group) {
            var step = parseInt(group.getAttribute('data-reveal-stagger'), 10) || 90;
            group.querySelectorAll(':scope > [data-reveal]').forEach(function (el, i) {
                el.style.setProperty('--reveal-delay', (i * step) + 'ms');
            });
        });
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    io.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        items.forEach(function (el) { io.observe(el); });
    }

    /* ── Header shrink on scroll ───────────────────────────────────── */
    function initHeader() {
        var header = document.querySelector('.vt-header');
        if (!header) return;
        var ticking = false;
        function update() {
            header.classList.toggle('is-scrolled', window.scrollY > 12);
            ticking = false;
        }
        window.addEventListener('scroll', function () {
            if (!ticking) { requestAnimationFrame(update); ticking = true; }
        }, { passive: true });
        update();
    }

    /* ── Pill nav indicator ────────────────────────────────────────── */
    function initPillNav() {
        document.querySelectorAll('.vt-pillnav').forEach(function (nav) {
            var indicator = nav.querySelector('.vt-pillnav__indicator');
            if (!indicator) return;
            var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
            var active = nav.querySelector('a.is-active');
            nav.classList.add('has-indicator');

            function moveTo(link) {
                if (!link) { indicator.classList.remove('is-ready'); return; }
                var first = !indicator.classList.contains('is-ready');
                if (first) indicator.style.transition = 'none'; // snap into place on first paint
                indicator.style.width = link.offsetWidth + 'px';
                indicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
                indicator.classList.add('is-ready');
                if (first) { void indicator.offsetWidth; indicator.style.transition = ''; }
                links.forEach(function (l) { l.classList.toggle('is-active', l === link); });
            }
            moveTo(active);
            links.forEach(function (l) {
                l.addEventListener('mouseenter', function () { moveTo(l); });
                l.addEventListener('focus', function () { moveTo(l); });
            });
            nav.addEventListener('mouseleave', function () { moveTo(active); });
            window.addEventListener('resize', function () { moveTo(nav.querySelector('a.is-active') || active); });
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveTo(active); });
            // Web fonts swap in after first paint → re-measure whenever the nav reflows
            if ('ResizeObserver' in window) {
                var ro = new ResizeObserver(function () {
                    var current = nav.matches(':hover') ? nav.querySelector('a.is-active') : active;
                    moveTo(current);
                });
                ro.observe(nav);
                links.forEach(function (l) { ro.observe(l); });
            }
            if (document.fonts && document.fonts.addEventListener) {
                document.fonts.addEventListener('loadingdone', function () { moveTo(active); });
            }
        });
    }

    /* ── Helpers ───────────────────────────────────────────────────── */
    function circularOffset(i, active, n) {
        var d = i - active;
        if (d > n / 2) d -= n;
        if (d < -n / 2) d += n;
        return d;
    }

    function interpolate(table, x) {
        // table: array indexed by |d| = 0..k; linear interpolation for fractional x
        var ax = Math.abs(x);
        var lo = Math.floor(ax), hi = Math.min(lo + 1, table.length - 1);
        if (lo >= table.length - 1) return table[table.length - 1];
        var t = ax - lo;
        return table[lo] + (table[hi] - table[lo]) * t;
    }

    /* ── Fan-shaped 3D coverflow carousel ──────────────────────────── */
    function Fan(root) {
        this.root = root;
        this.stage = root.querySelector('.vt-fan__stage');
        this.cards = Array.prototype.slice.call(root.querySelectorAll('.vt-fan__card'));
        this.n = this.cards.length;
        if (!this.stage || this.n === 0) return;
        this.active = Math.min(parseInt(root.getAttribute('data-start'), 10) || Math.floor((this.n - 1) / 2), this.n - 1);
        this.dragOffset = 0;
        this.live = root.querySelector('[data-fan-live]');
        this.dotsWrap = root.querySelector('.vt-fan__dots');
        this.autoplayMs = parseInt(root.getAttribute('data-autoplay'), 10) || 0;
        this.paused = false;
        this.timer = null;
        this.build();
        this.bind();
        this.measure();
        this.render();
        this.startAutoplay();
    }

    Fan.prototype.build = function () {
        var self = this;
        if (this.dotsWrap) {
            this.dots = this.cards.map(function (card, i) {
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'vt-fan__dot';
                b.setAttribute('aria-label', (card.getAttribute('data-name') || ('Hồ sơ ' + (i + 1))));
                b.addEventListener('click', function () { self.goTo(i, true); });
                self.dotsWrap.appendChild(b);
                return b;
            });
        }
        this.cards.forEach(function (card, i) {
            card.setAttribute('role', 'group');
            card.setAttribute('aria-roledescription', 'slide');
            card.setAttribute('aria-label', (i + 1) + ' / ' + self.n + (card.getAttribute('data-name') ? ' — ' + card.getAttribute('data-name') : ''));
        });
    };

    Fan.prototype.measure = function () {
        var w = this.root.clientWidth;
        var cardW, spread, range, rot, lift, scales, depth;
        if (w >= 1024) {           // desktop: 5 cards
            cardW = Math.min(290, Math.max(240, w * 0.22));
            spread = cardW * 0.74; range = 2; rot = 8; lift = 26;
            scales = [1.05, 0.93, 0.85, 0.78]; depth = 90;
        } else if (w >= 640) {     // tablet: 3 cards
            cardW = Math.min(270, w * 0.36);
            spread = cardW * 0.8; range = 1; rot = 7; lift = 22;
            scales = [1.03, 0.9, 0.8, 0.74]; depth = 70;
        } else {                   // mobile: 1 card + peeking sides
            cardW = Math.min(260, w * 0.68);
            spread = cardW * 0.78; range = 1; rot = 5; lift = 16;
            scales = [1, 0.86, 0.78, 0.72]; depth = 50;
        }
        this.cfg = { cardW: cardW, spread: spread, range: range, rot: rot, lift: lift, scales: scales, depth: depth };
        this.root.style.setProperty('--fan-card-w', Math.round(cardW) + 'px');
        // stage height = card height (4:5 media + footer ≈ 64) + room for curve
        var cardH = cardW * 1.25 + 100;
        var maxY = range * range * (lift * 0.55) + range * (lift * 0.45);
        this.stage.style.setProperty('--fan-h', Math.round(cardH + maxY + 40) + 'px');
    };

    Fan.prototype.render = function () {
        var c = this.cfg, self = this;
        this.cards.forEach(function (card, i) {
            var d = circularOffset(i, self.active, self.n) - self.dragOffset;
            var ad = Math.abs(d);
            var sign = d < 0 ? -1 : 1;
            var visible = ad <= c.range + 0.6;
            var x = d * c.spread * (1 - Math.min(ad, 3) * 0.04);
            var y = ad * ad * (c.lift * 0.55) + ad * (c.lift * 0.45);   // centre highest, arc downwards
            var z = -ad * c.depth;
            var r = sign * Math.min(ad, c.range + 1) * c.rot;
            var s = interpolate(c.scales, ad);
            card.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')';
            card.style.zIndex = String(100 - Math.round(ad * 10));
            card.style.opacity = visible ? (ad > c.range ? Math.max(0, 1 - (ad - c.range) / 0.6) : 1) : 0;
            card.style.filter = ad >= 1 ? 'saturate(' + (1 - Math.min(ad, 2) * 0.08) + ')' : '';
            var pos = Math.round(circularOffset(i, self.active, self.n));
            card.setAttribute('data-pos', String(pos));
            var hidden = Math.abs(pos) > c.range;
            card.setAttribute('aria-hidden', hidden ? 'true' : 'false');
            card.style.pointerEvents = hidden ? 'none' : '';
            card.querySelectorAll('a, button').forEach(function (el) {
                if (pos === 0) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1');
            });
        });
        if (this.dots) this.dots.forEach(function (dot, i) { dot.setAttribute('aria-current', i === self.active ? 'true' : 'false'); });
    };

    Fan.prototype.goTo = function (i, user) {
        this.active = ((i % this.n) + this.n) % this.n;
        this.dragOffset = 0;
        this.render();
        if (this.live) {
            var name = this.cards[this.active].getAttribute('data-name') || '';
            this.live.textContent = name + ' (' + (this.active + 1) + '/' + this.n + ')';
        }
        if (user) this.restartAutoplay();
    };
    Fan.prototype.next = function (user) { this.goTo(this.active + 1, user); };
    Fan.prototype.prev = function (user) { this.goTo(this.active - 1, user); };

    Fan.prototype.startAutoplay = function () {
        var self = this;
        if (!this.autoplayMs || reduceMotion || this.n < 2) return;
        clearInterval(this.timer);
        this.timer = setInterval(function () {
            if (!self.paused && !document.hidden && self.inView !== false) self.next(false);
        }, this.autoplayMs);
    };
    Fan.prototype.restartAutoplay = function () { if (this.timer) this.startAutoplay(); };

    Fan.prototype.bind = function () {
        var self = this, stage = this.stage;
        var prevBtn = this.root.querySelector('[data-fan-prev]');
        var nextBtn = this.root.querySelector('[data-fan-next]');
        if (prevBtn) prevBtn.addEventListener('click', function () { self.prev(true); });
        if (nextBtn) nextBtn.addEventListener('click', function () { self.next(true); });

        // Keyboard
        stage.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') { e.preventDefault(); self.next(true); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); self.prev(true); }
            else if (e.key === 'Home') { e.preventDefault(); self.goTo(0, true); }
            else if (e.key === 'End') { e.preventDefault(); self.goTo(self.n - 1, true); }
        });

        // Pause on hover / focus
        this.root.addEventListener('mouseenter', function () { self.paused = true; });
        this.root.addEventListener('mouseleave', function () { self.paused = false; });
        this.root.addEventListener('focusin', function () { self.paused = true; });
        this.root.addEventListener('focusout', function () { self.paused = false; });

        if ('IntersectionObserver' in window) {
            new IntersectionObserver(function (en) { self.inView = en[0].isIntersecting; }, { threshold: 0.2 }).observe(this.root);
        }

        // Drag / swipe (pointer events; vertical page scroll stays native via touch-action: pan-y)
        var startX = 0, startY = 0, dragging = false, moved = false, pid = null, lastX = 0, lastT = 0, vel = 0;
        stage.addEventListener('pointerdown', function (e) {
            if (e.button !== undefined && e.button !== 0) return;
            startX = lastX = e.clientX; startY = e.clientY; lastT = performance.now(); vel = 0;
            dragging = true; moved = false; pid = e.pointerId;
            self.paused = true;
        });
        stage.addEventListener('pointermove', function (e) {
            if (!dragging || e.pointerId !== pid) return;
            var dx = e.clientX - startX, dy = e.clientY - startY;
            if (!moved) {
                if (Math.abs(dx) < 6) return;
                if (Math.abs(dy) > Math.abs(dx)) { dragging = false; return; } // vertical intent → let page scroll
                moved = true;
                stage.classList.add('is-dragging');
                try { stage.setPointerCapture(pid); } catch (err) { /* noop */ }
            }
            var now = performance.now();
            vel = (e.clientX - lastX) / Math.max(1, now - lastT);
            lastX = e.clientX; lastT = now;
            self.dragOffset = -dx / self.cfg.spread;
            self.render();
        });
        function end(e) {
            if (!dragging && !moved) return;
            dragging = false;
            stage.classList.remove('is-dragging');
            if (moved) {
                // flick momentum: velocity (px/ms) projected ~180ms ahead, in card units
                var projected = self.dragOffset - (vel * 180) / self.cfg.spread;
                var steps = Math.round(projected);
                if (steps === 0 && Math.abs(self.dragOffset) > 0.18) steps = self.dragOffset > 0 ? 1 : -1;
                self.goTo(self.active + steps, true);
                stage.dataset.justDragged = '1';
                setTimeout(function () { delete stage.dataset.justDragged; }, 60);
            }
            self.paused = self.root.matches(':hover');
            moved = false;
        }
        stage.addEventListener('pointerup', end);
        stage.addEventListener('pointercancel', end);
        stage.addEventListener('lostpointercapture', end);

        // Click a side card → bring it to centre (do not follow its links)
        this.cards.forEach(function (card, i) {
            card.addEventListener('click', function (e) {
                if (stage.dataset.justDragged) { e.preventDefault(); e.stopPropagation(); return; }
                var pos = parseInt(card.getAttribute('data-pos'), 10);
                if (pos !== 0) { e.preventDefault(); self.goTo(i, true); }
            }, true);
        });
        // Prevent native image/link dragging ghost
        stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

        var rt;
        window.addEventListener('resize', function () {
            clearTimeout(rt);
            rt = setTimeout(function () { self.measure(); self.render(); }, 120);
        });
    };

    /* ── Stacked card carousel (testimonials) ──────────────────────── */
    function Stack(root) {
        this.root = root;
        this.cards = Array.prototype.slice.call(root.querySelectorAll('.vt-stack__card'));
        this.n = this.cards.length;
        if (!this.n) return;
        this.active = 0;
        var self = this, wrap = root.closest('[data-stack-wrap]') || root.parentElement;
        this.counter = wrap.querySelector('[data-stack-counter]');
        var p = wrap.querySelector('[data-stack-prev]'), nx = wrap.querySelector('[data-stack-next]');
        if (p) p.addEventListener('click', function () { self.go(-1); });
        if (nx) nx.addEventListener('click', function () { self.go(1); });
        root.addEventListener('keydown', function (e) {
            if (e.key === 'ArrowRight') { e.preventDefault(); self.go(1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); self.go(-1); }
        });
        var sx = 0, sy = 0, on = false;
        root.addEventListener('pointerdown', function (e) { sx = e.clientX; sy = e.clientY; on = true; });
        root.addEventListener('pointerup', function (e) {
            if (!on) return; on = false;
            var dx = e.clientX - sx, dy = e.clientY - sy;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) self.go(dx < 0 ? 1 : -1);
        });
        this.render();
    }
    Stack.prototype.go = function (step) { this.active = (this.active + step + this.n) % this.n; this.render(); };
    Stack.prototype.render = function () {
        var self = this;
        this.cards.forEach(function (card, i) {
            var k = (i - self.active + self.n) % self.n; // 0 = top
            var rot = [0, -4, 5, -7][Math.min(k, 3)];
            var tx = [0, -14, 16, -20][Math.min(k, 3)];
            var ty = k * 10;
            card.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0) rotate(' + rot + 'deg) scale(' + (1 - k * 0.035) + ')';
            card.style.zIndex = String(50 - k);
            card.style.opacity = k > 3 ? 0 : 1;
            card.setAttribute('aria-hidden', k === 0 ? 'false' : 'true');
            card.querySelectorAll('a,button').forEach(function (el) { if (k === 0) el.removeAttribute('tabindex'); else el.setAttribute('tabindex', '-1'); });
        });
        if (this.counter) this.counter.textContent = (this.active + 1) + ' / ' + this.n;
    };

    onReady(function () {
        initHeader();
        initPillNav();
        initReveal();
        initAppNav();
        keepPhrases();
        initAutoScroll();
        document.querySelectorAll('[data-vt-fan]').forEach(function (el) { el.__vtFan = new Fan(el); });
        document.querySelectorAll('[data-vt-stack]').forEach(function (el) { el.__vtStack = new Stack(el); });
    });

    window.VTFan = Fan;
    window.VTStack = Stack;
})();
