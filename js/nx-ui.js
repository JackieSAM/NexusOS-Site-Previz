/* ==========================================================================
   NexusOS — nx-ui.js
   Dependency-free runtime for page-level UI. Loaded on every content page.

   Contains:
     1. Scroll-reveal  (.nx-reveal / .nx-reveal-child  ->  .is-visible)
     2. FAQ accordion  (#nxFaqPageList / .nx-faq-page-item)
     3. Free-tools calculators (global fns referenced by inline onclick=)

   DESIGN CONTRACT — read before editing:
   The reveal CSS is progressive enhancement. Content is VISIBLE by default.
   The `nx-js` class on <html> is what arms the hidden-then-animate state, and
   it is set by the inline bootstrap in each page's <head> (not here), so the
   opacity:0 applies before first paint and there is no flash. If this file
   fails to load, the head bootstrap's own timer strips `nx-js` again and the
   content appears. Never make content visibility depend solely on this file.

   ELEMENT CONTRACT — the calculator functions below are written against the
   real ids in each free-tools page. They are NOT interchangeable. Verify the
   markup before renaming anything:
     roas-calculator    adSpend, revenue            -> result/Value/Label/Tag
     beroas-calculator  productPrice, cogs, otherCosts -> + resultNote
     cpa-calculator     adSpend, conversions        -> result/Value/Label/Tag
     numbers-breakdown  number                      -> resultValue, resultLabel
     interest-explorer  keyword                     -> interestsGrid, noResults
     theme-detector     storeUrl, detectBtn         -> loader, themeCard
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;

  // Tells the <head> bootstrap that this file loaded, so it does not strip
  // the `nx-js` class as a failure fallback. Must be set synchronously.
  window.__nxUI = true;

  /* Reveal everything unconditionally and stop animating. Idempotent. */
  function revealAll() {
    var els = document.querySelectorAll('.nx-reveal, .nx-reveal-child');
    for (var i = 0; i < els.length; i++) els[i].classList.add('is-visible');
    root.classList.add('nx-reveal-done');
  }

  function ready(fn) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
      fn();
    }
  }

  function byId(id) { return document.getElementById(id); }

  /* ---------------------------------------------------------------- reveal */
  /* Must be re-runnable: Barba replaces the entire <main> container on every
     navigation, so a fresh set of elements has to be armed each time. Any
     observer left over from the previous container is disconnected first, and
     elements that are already revealed are left untouched. */
  var revealIO = null;
  var revealTimer = null;

  function initReveal() {
    var els = document.querySelectorAll('.nx-reveal, .nx-reveal-child');
    if (revealIO) { revealIO.disconnect(); revealIO = null; }
    if (!els.length) { root.classList.add('nx-reveal-done'); return; }

    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced || !('IntersectionObserver' in window)) {
      revealAll();
      return;
    }

    var io = revealIO = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        if (!e.isIntersecting) continue;
        var el = e.target;
        // Stagger direct children of a .nx-reveal-child container.
        if (el.classList.contains('nx-reveal-child')) {
          var kids = el.children, n = 0;
          for (var k = 0; k < kids.length; k++) {
            kids[k].style.transitionDelay = (n++ * 70) + 'ms';
          }
        }
        el.classList.add('is-visible');
        io.unobserve(el);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });

    for (var j = 0; j < els.length; j++) {
      if (els[j].classList.contains('is-visible')) continue;
      // Anything already on screen (or above it) shows immediately, so the
      // first viewport is never blank while waiting for a scroll event.
      var r = els[j].getBoundingClientRect();
      if (r.top < window.innerHeight * 0.95) {
        els[j].classList.add('is-visible');
      } else {
        io.observe(els[j]);
      }
    }

    // Belt-and-braces: if anything is still hidden after 2.5s, show it. The
    // timer is replaced on every re-init so a stale one from the previous
    // container cannot fire against the new one and skip its animation.
    if (revealTimer) window.clearTimeout(revealTimer);
    revealTimer = window.setTimeout(revealAll, 2500);
  }

  /* ------------------------------------------------------------- accordion */
  function initFaq() {
    var lists = document.querySelectorAll('#nxFaqPageList, .nx-faq-page-right');
    if (!lists.length) return;

    for (var l = 0; l < lists.length; l++) {
      var items = lists[l].querySelectorAll('.nx-faq-page-item');

      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var row = item.querySelector('.nx-faq-page-row');
        var wrap = item.querySelector('.nx-faq-page-answer-wrap');
        if (!row || !wrap) continue;

        // Re-runnable: never bind the same row twice. Barba swaps in a fresh
        // container (unbound rows), but a re-init against the *same* container
        // would otherwise double-bind and make every click a no-op.
        if (row.getAttribute('data-nx-faq-bound') === '1') continue;
        row.setAttribute('data-nx-faq-bound', '1');

        // First item open by default so the column never looks empty.
        if (i === 0) item.classList.add('is-open');

        // Accessibility: the row is the control, the wrap is the region.
        var id = 'nxFaqAns' + l + '_' + i;
        wrap.id = id;
        row.setAttribute('role', 'button');
        row.setAttribute('tabindex', '0');
        row.setAttribute('aria-controls', id);
        row.setAttribute('aria-expanded', i === 0 ? 'true' : 'false');

        row.addEventListener('click', onToggle);
        row.addEventListener('keydown', onKey);
      }
    }

    function onKey(ev) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
        ev.preventDefault();
        onToggle.call(this, ev);
      }
    }

    function onToggle() {
      var item = this.closest('.nx-faq-page-item');
      if (!item) return;
      var list = item.parentNode;
      var open = item.classList.contains('is-open');

      // Single-open accordion: close siblings first.
      var sibs = list.querySelectorAll('.nx-faq-page-item.is-open');
      for (var s = 0; s < sibs.length; s++) {
        sibs[s].classList.remove('is-open');
        var sr = sibs[s].querySelector('.nx-faq-page-row');
        if (sr) sr.setAttribute('aria-expanded', 'false');
      }

      if (!open) {
        item.classList.add('is-open');
        this.setAttribute('aria-expanded', 'true');
      }
    }
  }

  /* ----------------------------------------------------------- calculators */
  function INR(n) {
    try {
      return n.toLocaleString('en-IN', {
        maximumFractionDigits: 2, minimumFractionDigits: 0
      });
    } catch (e) { return String(Math.round(n * 100) / 100); }
  }

  function num(id) {
    var el = byId(id);
    if (!el) return NaN;
    var v = String(el.value).replace(/,/g, '').replace(/[₹\s]/g, '').trim();
    return v === '' ? NaN : Number(v);
  }

  function setText(id, txt) {
    var el = byId(id);
    if (el) el.textContent = txt == null ? '' : txt;
  }

  /* Paint the shared result block. Only writes to nodes the page actually has.
     tone: 'good' | 'warn' | 'bad' | ''
     longValue: true when the value is a sentence rather than a figure, so the
     2rem display size is stepped down to stay readable. */
  function show(o) {
    var box = byId('result');
    if (!box) return;
    if ('value' in o) {
      setText('resultValue', o.value);
      var v = byId('resultValue');
      if (v) v.classList[o.longValue ? 'add' : 'remove']('tool-result__value--text');
    }
    if ('label' in o) setText('resultLabel', o.label);
    if ('tag' in o) setText('resultTag', o.tag);
    if ('note' in o) setText('resultNote', o.note);
    box.setAttribute('data-tone', o.tone || '');
    box.setAttribute('aria-live', 'polite');
    box.classList.add('is-visible');
  }

  function bad(msg) {
    show({ value: '—', label: 'Check your inputs', tag: '', note: msg, tone: 'bad' });
  }

  /* --- ROAS ---------------------------------------------------------------
     ids: adSpend, revenue */
  window.calculateROAS = function () {
    var spend = num('adSpend'), rev = num('revenue');
    if (!isFinite(spend) || spend <= 0 || !isFinite(rev) || rev < 0) {
      return bad('Enter an ad spend greater than zero, and your revenue.');
    }
    var roas = rev / spend;
    var tag = roas >= 4 ? 'Strong — scale what is working'
            : roas >= 2 ? 'Workable — tighten creative and targeting'
            : roas >= 1 ? 'Breaking even before costs'
            : 'Losing money on every rupee spent';
    show({
      value: roas.toFixed(2) + 'x',
      label: 'Return on ad spend',
      tag: tag,
      note: '₹' + INR(rev) + ' revenue on ₹' + INR(spend) + ' spend — ₹' +
            INR(rev - spend) + ' gross return.',
      tone: roas >= 2 ? 'good' : roas >= 1 ? 'warn' : 'bad'
    });
  };

  /* --- Break-even ROAS ----------------------------------------------------
     ids: productPrice, cogs, otherCosts   (otherCosts optional)
     Break-even ROAS = 1 / contribution margin. */
  window.calculateBEROAS = function () {
    var price = num('productPrice'), cogs = num('cogs'), other = num('otherCosts');
    if (!isFinite(other)) other = 0;

    if (!isFinite(price) || price <= 0 || !isFinite(cogs) || cogs < 0 || other < 0) {
      return bad('Enter a product price above zero and your cost of goods.');
    }
    var profit = price - cogs - other;
    if (profit <= 0) {
      return show({
        value: '∞',
        label: 'Break-even ROAS',
        tag: 'No margin to advertise against',
        note: 'Costs of ₹' + INR(cogs + other) + ' meet or exceed your ₹' +
              INR(price) + ' price, so no amount of ad revenue breaks even. ' +
              'Raise the price or cut cost per unit first.',
        tone: 'bad'
      });
    }
    var margin = profit / price;
    var be = 1 / margin;
    show({
      value: be.toFixed(2) + 'x',
      label: 'Break-even ROAS',
      tag: (margin * 100).toFixed(1) + '% contribution margin',
      note: '₹' + INR(profit) + ' profit per unit before ads. You need ₹' +
            be.toFixed(2) + ' back for every ₹1 of ad spend just to break even — ' +
            'target at least ' + (be * 1.5).toFixed(2) + 'x to actually make money.',
      tone: be <= 2 ? 'good' : be <= 4 ? 'warn' : 'bad'
    });
  };

  /* --- CPA ----------------------------------------------------------------
     ids: adSpend, conversions */
  window.calculateCPA = function () {
    var spend = num('adSpend'), conv = num('conversions');
    if (!isFinite(spend) || spend < 0 || !isFinite(conv) || conv <= 0) {
      return bad('Enter your ad spend and a conversion count above zero.');
    }
    var cpa = spend / conv;
    show({
      value: '₹' + INR(cpa),
      label: 'Cost per acquisition',
      tag: INR(conv) + ' conversions from ₹' + INR(spend),
      note: 'You paid ₹' + INR(cpa) + ' for each conversion. Compare this against ' +
            'your contribution margin per order — if CPA is higher, the campaign ' +
            'is buying revenue at a loss.',
      tone: ''
    });
  };

  /* --- Number to words (Indian format) ------------------------------------
     id: number  ->  resultValue */
  var ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight',
    'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
    'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  var TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy',
    'Eighty', 'Ninety'];

  function twoDigits(n) {
    if (n < 20) return ONES[n];
    var t = TENS[Math.floor(n / 10)];
    return n % 10 ? t + ' ' + ONES[n % 10] : t;
  }

  function threeDigits(n) {
    var out = '';
    if (n > 99) {
      out = ONES[Math.floor(n / 100)] + ' Hundred';
      n = n % 100;
      if (n) out += ' ' + twoDigits(n);
      return out;
    }
    return twoDigits(n);
  }

  /* Indian grouping: crore, lakh, thousand, hundred. */
  function indianWords(n) {
    if (n === 0) return 'Zero';
    var parts = [];
    var crore = Math.floor(n / 10000000); n = n % 10000000;
    var lakh = Math.floor(n / 100000);   n = n % 100000;
    var thou = Math.floor(n / 1000);     n = n % 1000;

    if (crore) {
      // Beyond 99 crore, express the crore count itself in Indian grouping.
      parts.push((crore > 999 ? indianWords(crore) : threeDigits(crore)) + ' Crore');
    }
    if (lakh) parts.push(twoDigits(lakh) + ' Lakh');
    if (thou) parts.push(twoDigits(thou) + ' Thousand');
    if (n) parts.push(threeDigits(n));
    return parts.join(' ');
  }

  window.convertNumber = function () {
    var el = byId('number');
    var raw = el ? String(el.value).replace(/,/g, '').trim() : '';
    var n = raw === '' ? NaN : Number(raw);

    if (!isFinite(n) || n < 0) {
      return show({
        value: '—',
        label: 'Enter a positive number to convert',
        tone: 'bad'
      });
    }
    if (n > 99999999999) {
      return show({
        value: '—',
        label: 'Enter a number up to 99,99,99,99,999',
        tone: 'bad'
      });
    }

    var rupees = Math.floor(n);
    var paise = Math.round((n - rupees) * 100);
    var words = indianWords(rupees) + (rupees === 1 ? ' Rupee' : ' Rupees');
    if (paise) {
      words += ' and ' + twoDigits(paise) + (paise === 1 ? ' Paisa' : ' Paise');
    }
    words += ' Only';

    show({
      value: words,
      label: '₹' + INR(n) + '  ·  in words, Indian format',
      longValue: true,
      tone: 'good'
    });
  };

  /* --- Interest explorer --------------------------------------------------
     id: keyword  ->  interestsGrid (+ noResults)
     Suggests adjacent ad-targeting interests. These are suggestions to seed
     research in Ads Manager, not audience-size estimates — we deliberately
     show no numbers rather than invent them. */
  var SEEDS = {
    fitness: ['Bodybuilding', 'CrossFit', 'Gym', 'Physical fitness', 'Personal trainer',
      'Weight training', 'Yoga', 'Running', 'Protein supplements', 'Health club',
      'HIIT', 'Marathon', 'Cult.fit', 'Decathlon', 'Nutrition'],
    fashion: ['Fashion accessories', 'Clothing', 'Streetwear', 'Luxury goods', 'Zara',
      'H&M', 'Myntra', 'Online shopping', 'Fashion design', 'Boutique',
      'Ethnic wear', 'Sneakers', 'Handbags', 'Vogue', 'Fast fashion'],
    tech: ['Technology', 'Consumer electronics', 'Software', 'Gadget', 'Smartphone',
      'Artificial intelligence', 'Startup company', 'TechCrunch', 'Cloud computing',
      'Programming', 'Laptop', 'Wearable technology', 'SaaS', 'Open source', 'Robotics'],
    beauty: ['Cosmetics', 'Skin care', 'Makeup', 'Hair care', 'Nykaa', 'Sephora',
      'Beauty salon', 'Organic cosmetics', 'Perfume', 'Nail art', 'Sunscreen',
      'Anti-aging', 'Spa', 'Grooming', 'Serum'],
    food: ['Cooking', 'Restaurant', 'Food delivery', 'Zomato', 'Swiggy', 'Baking',
      'Vegetarianism', 'Organic food', 'Street food', 'Coffee', 'Recipe',
      'Home chef', 'Fine dining', 'Snack food', 'Meal kit'],
    travel: ['Tourism', 'Air travel', 'Hotel', 'Adventure travel', 'MakeMyTrip',
      'Backpacking', 'Airbnb', 'Beach', 'Trekking', 'Road trip',
      'Travel agency', 'Passport', 'Cruise ship', 'Ecotourism', 'Homestay'],
    pets: ['Dog', 'Cat', 'Pet food', 'Veterinarian', 'Pet adoption', 'Dog training',
      'Aquarium', 'Pet grooming', 'Animal shelter', 'Pet supplies',
      'Puppy', 'Kitten', 'Bird', 'Dog walking', 'Pet insurance'],
    gaming: ['Video games', 'Esports', 'PlayStation', 'Xbox', 'Mobile game', 'Steam',
      'Twitch', 'BGMI', 'Gaming computer', 'Nintendo', 'Streaming',
      'Role-playing game', 'Discord', 'Console', 'Game developer'],
    finance: ['Investment', 'Personal finance', 'Mutual fund', 'Stock market', 'Zerodha',
      'Credit card', 'Insurance', 'Cryptocurrency', 'Savings account', 'Tax',
      'Retirement planning', 'Loan', 'Banking', 'Financial adviser', 'Budget'],
    education: ['Online education', 'E-learning', 'Coursera', 'Udemy', 'Student',
      'Tutoring', 'Scholarship', 'University', 'Test preparation', 'Coaching',
      'Study abroad', 'Skill development', 'Certification', 'Library', 'Exam'],
    home: ['Interior design', 'Home improvement', 'Furniture', 'IKEA', 'Gardening',
      'Home decor', 'DIY', 'Kitchen', 'Real estate', 'Renovation',
      'Cleaning', 'Lighting', 'Smart home', 'Storage', 'Architecture'],
    business: ['Entrepreneurship', 'Small business', 'Marketing', 'Advertising',
      'E-commerce', 'Shopify', 'Digital marketing', 'LinkedIn', 'Sales',
      'Startup company', 'Consulting', 'Freelancing', 'Business software',
      'Productivity', 'Networking'],
    jewellery: ['Jewellery', 'Gold', 'Diamond', 'Tanishq', 'Silver', 'Wedding',
      'Gemstone', 'Bridal', 'Luxury goods', 'Watch', 'Earrings',
      'Necklace', 'Artificial jewellery', 'Gifting', 'Precious metal'],
    photography: ['Photography', 'Camera', 'Canon', 'Nikon', 'Portrait photography',
      'Videography', 'Adobe Lightroom', 'Wedding photography', 'Drone',
      'Stock photography', 'Editing', 'Lens', 'Studio', 'Travel photography', 'Film'],
    music: ['Music', 'Spotify', 'Concert', 'Guitar', 'Music production', 'DJ',
      'Bollywood music', 'Hip hop music', 'Singing', 'Piano',
      'Headphones', 'Vinyl', 'Music festival', 'Songwriter', 'Karaoke'],
    sports: ['Cricket', 'Football', 'IPL', 'Basketball', 'Badminton', 'Tennis',
      'Sportswear', 'Nike', 'Adidas', 'Athletics', 'Swimming',
      'Sports equipment', 'Kabaddi', 'Formula One', 'Olympics'],
    parenting: ['Parenting', 'Motherhood', 'Baby products', 'Pregnancy', 'Child care',
      'Toys', 'Preschool', 'Diaper', 'FirstCry', 'Family',
      'Baby food', 'Newborn', 'Kids clothing', 'Nursery', 'Playgroup'],
    health: ['Health care', 'Nutrition', 'Mental health', 'Ayurveda', 'Meditation',
      'Wellness', 'Dietary supplement', 'Weight loss', 'Physician',
      'Pharmacy', 'Diabetes', 'Immunity', 'Sleep', 'Physiotherapy', 'Yoga'],
    automotive: ['Car', 'Motorcycle', 'Automobile', 'Electric vehicle', 'Tata Motors',
      'Royal Enfield', 'Car modification', 'Auto racing', 'Road trip',
      'Car insurance', 'SUV', 'Car audio', 'Tyres', 'Mechanic', 'Used car'],
    realestate: ['Real estate', 'Property', 'Apartment', 'Home buying', 'Mortgage',
      'Interior design', 'Investment', 'Housing.com', 'Rent', 'Builder',
      'Commercial property', 'Plot', 'Home loan', 'Architecture', 'Relocation']
  };

  var ALIASES = {
    fitness: ['gym', 'workout', 'exercise', 'bodybuilding', 'yoga', 'health club'],
    fashion: ['clothing', 'apparel', 'style', 'streetwear', 'saree', 'kurta', 'shoes', 'sneakers'],
    tech: ['technology', 'software', 'gadgets', 'ai', 'electronics', 'saas', 'startup', 'coding'],
    beauty: ['makeup', 'cosmetics', 'skincare', 'skin care', 'haircare', 'salon', 'grooming'],
    food: ['restaurant', 'cooking', 'recipe', 'snacks', 'coffee', 'bakery', 'cafe', 'dining'],
    travel: ['tourism', 'holiday', 'vacation', 'trip', 'flights', 'hotels', 'trekking'],
    pets: ['pet', 'dog', 'dogs', 'cat', 'cats', 'puppy', 'animal'],
    gaming: ['games', 'game', 'esports', 'gamer', 'console', 'pubg', 'bgmi'],
    finance: ['money', 'investing', 'investment', 'stocks', 'trading', 'insurance', 'crypto', 'banking'],
    education: ['learning', 'edtech', 'courses', 'course', 'study', 'school', 'college', 'exam'],
    home: ['furniture', 'decor', 'interior', 'kitchen', 'garden', 'gardening', 'homeware'],
    business: ['marketing', 'ecommerce', 'e-commerce', 'agency', 'b2b', 'entrepreneur', 'shopify', 'ads'],
    jewellery: ['jewelry', 'gold', 'diamond', 'silver', 'ornaments'],
    photography: ['photo', 'camera', 'videography', 'filmmaking'],
    music: ['songs', 'audio', 'guitar', 'singer', 'concert'],
    sports: ['cricket', 'football', 'soccer', 'badminton', 'tennis', 'athlete', 'sport'],
    parenting: ['baby', 'kids', 'children', 'mom', 'moms', 'mother', 'toddler'],
    health: ['wellness', 'medical', 'nutrition', 'ayurveda', 'supplements', 'mental health'],
    automotive: ['car', 'cars', 'bike', 'bikes', 'auto', 'motorcycle', 'ev'],
    realestate: ['real estate', 'property', 'realty', 'housing', 'apartment']
  };

  function matchSeed(kw) {
    if (SEEDS[kw]) return kw;
    for (var key in ALIASES) {
      if (!ALIASES.hasOwnProperty(key)) continue;
      var list = ALIASES[key];
      for (var i = 0; i < list.length; i++) {
        if (kw === list[i]) return key;
      }
    }
    // Loose contains-match as a second pass.
    for (var key2 in ALIASES) {
      if (!ALIASES.hasOwnProperty(key2)) continue;
      if (kw.indexOf(key2) !== -1) return key2;
      var l2 = ALIASES[key2];
      for (var j = 0; j < l2.length; j++) {
        if (l2[j].length > 3 && kw.indexOf(l2[j]) !== -1) return key2;
      }
    }
    return null;
  }

  function titleCase(s) {
    return s.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
  }

  /* Human-readable chip tags. The SEEDS keys are lookup slugs, so using them
     raw renders "Bodybuilding fitness" / "Property realestate". Only keys whose
     display form is not just titleCase(key) need an entry here. */
  var SEED_LABELS = {
    tech: 'Technology',
    realestate: 'Real estate',
    jewellery: 'Jewellery & luxury'
  };

  function seedLabel(key) {
    return SEED_LABELS[key] || titleCase(key);
  }

  var GENERIC = ['{k} enthusiasts', '{k} lovers', 'Online shopping', '{k} brands',
    '{k} blogs', '{k} products', 'Shopping and fashion', '{k} reviews',
    '{k} community', 'Small business', 'Online advertising', '{k} deals'];

  function deriveInterests(kw) {
    var seedKey = matchSeed(kw);
    var out = [];
    var seen = {};

    function push(name, tag) {
      var k = name.toLowerCase();
      if (seen[k]) return;
      seen[k] = 1;
      out.push({ name: name, tag: tag });
    }

    var pretty = titleCase(kw);
    push(pretty, 'exact match');

    if (seedKey) {
      var list = SEEDS[seedKey];
      var label = seedLabel(seedKey);
      for (var i = 0; i < list.length; i++) push(list[i], label);
    }
    for (var g = 0; g < GENERIC.length && out.length < 16; g++) {
      push(GENERIC[g].replace('{k}', pretty), 'broad');
    }
    return out.slice(0, 16);
  }

  window.exploreInterests = function () {
    var el = byId('keyword');
    var box = byId('result');
    var grid = byId('interestsGrid');
    var none = byId('noResults');
    var kw = el ? String(el.value).trim().toLowerCase() : '';

    if (none) none.classList.remove('is-visible');
    if (box) box.classList.remove('is-visible');

    if (kw.length < 2) {
      if (none) {
        none.textContent = 'Type a keyword with at least two characters.';
        none.classList.add('is-visible');
      }
      return;
    }

    var items = deriveInterests(kw);
    if (!items.length) {
      if (none) {
        none.textContent = 'No interests found. Try a different keyword.';
        none.classList.add('is-visible');
      }
      return;
    }

    if (grid) {
      grid.textContent = '';
      for (var i = 0; i < items.length; i++) {
        var card = document.createElement('div');
        card.className = 'interest-chip';
        var n = document.createElement('span');
        n.className = 'interest-chip__name';
        n.textContent = items[i].name;
        var t = document.createElement('span');
        t.className = 'interest-chip__tag';
        t.textContent = items[i].tag;
        card.appendChild(n);
        card.appendChild(t);
        grid.appendChild(card);
      }
    }
    if (box) {
      box.setAttribute('aria-live', 'polite');
      box.classList.add('is-visible');
    }
  };

  /* --- Shopify theme detector ---------------------------------------------
     ids: storeUrl, detectBtn -> loader, themeCard
     A browser cannot read another origin's HTML (CORS), so this validates and
     normalises the URL and hands the user a real next step rather than
     inventing a theme name. */
  window.detectTheme = function () {
    var el = byId('storeUrl');
    var btn = byId('detectBtn');
    var loader = byId('loader');
    var box = byId('result');
    var card = byId('themeCard');
    var raw = el ? String(el.value).trim() : '';

    if (box) box.classList.remove('is-visible');

    function fail(msg) {
      if (loader) loader.classList.remove('is-visible');
      if (btn) { btn.disabled = false; btn.textContent = 'Detect Theme'; }
      if (card) {
        card.textContent = '';
        card.setAttribute('data-tone', 'bad');
        var h = document.createElement('div');
        h.className = 'theme-card__title';
        h.textContent = 'That URL does not look right';
        var p = document.createElement('p');
        p.className = 'theme-card__note';
        p.textContent = msg;
        card.appendChild(h);
        card.appendChild(p);
      }
      if (box) box.classList.add('is-visible');
    }

    if (!raw) return fail('Paste a store URL, for example example-store.myshopify.com');

    var url;
    try {
      url = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
    } catch (e) {
      return fail('Could not read that as a web address. Try the full domain, e.g. example-store.myshopify.com');
    }
    if (url.hostname.indexOf('.') === -1) {
      return fail('Include the full domain, e.g. example-store.myshopify.com');
    }

    if (loader) loader.classList.add('is-visible');
    if (btn) { btn.disabled = true; btn.textContent = 'Analyzing…'; }

    window.setTimeout(function () {
      if (loader) loader.classList.remove('is-visible');
      if (btn) { btn.disabled = false; btn.textContent = 'Detect Theme'; }
      if (!card) return;

      card.textContent = '';
      card.setAttribute('data-tone', 'warn');

      var host = url.hostname.replace(/^www\./, '');
      var likely = /myshopify\.com$/i.test(host);

      var title = document.createElement('div');
      title.className = 'theme-card__title';
      title.textContent = host;

      var badge = document.createElement('span');
      badge.className = 'theme-card__badge';
      badge.textContent = likely ? 'Shopify-hosted domain' : 'Custom domain';

      var note = document.createElement('p');
      note.className = 'theme-card__note';
      note.textContent = 'Theme detection reads the store’s page source, which a ' +
        'browser cannot fetch from another domain. To check it yourself right now: ' +
        'open the store, view page source, and search for "Shopify.theme" — the ' +
        'theme name and id sit right there.';

      var steps = document.createElement('ol');
      steps.className = 'theme-card__steps';
      var lines = [
        'Open https://' + host + ' in a new tab.',
        'Press Ctrl+U (Cmd+Option+U on Mac) to view the source.',
        'Search the page for Shopify.theme — the "name" value is the theme.'
      ];
      for (var i = 0; i < lines.length; i++) {
        var li = document.createElement('li');
        li.textContent = lines[i];
        steps.appendChild(li);
      }

      card.appendChild(title);
      card.appendChild(badge);
      card.appendChild(note);
      card.appendChild(steps);
      if (box) {
        box.setAttribute('aria-live', 'polite');
        box.classList.add('is-visible');
      }
    }, 650);
  };

  /* ------------------------------------------------------------------ boot */
  /* Every init below must be idempotent and re-runnable, because this file is
     parsed exactly ONCE per browser session while the page content is replaced
     many times: `body` is `data-barba="wrapper"` and `main.main-wrapper` is
     `data-barba="container"`, so Barba swaps only the <main>. A one-shot boot
     leaves each newly-inserted container with `.nx-js .nx-reveal {opacity:0}`
     armed and nothing to add `.is-visible` — i.e. a blank page — and with an
     unwired accordion. See the DESIGN CONTRACT at the top of this file. */
  function boot() {
    root.classList.remove('nx-reveal-done');
    initReveal();
    initFaq();
  }

  ready(boot);

  // Exposed so the Barba bridge in nx-inject.js (and anything else that swaps
  // page content) can re-run page-level init without reloading this file.
  window.__nxUIBoot = boot;
  window.__nxUIRevealAll = revealAll;

  /* Re-init after every Barba page transition. `afterEnter` is the correct
     hook: the animation layer's own `pageReady` step has by then cleared the
     temporary `position:fixed` off the incoming container and scrolled to top,
     so getBoundingClientRect() readings are accurate. Barba loads with `defer`
     and so is not guaranteed to exist yet — retry, exactly as navReset() in
     nx-inject.js already does. */
  (function registerBarba() {
    var tries = 0;
    function reg() {
      if (window.barba && window.barba.hooks) {
        window.barba.hooks.afterEnter(boot);
        return;
      }
      // ~12s of retries, then give up quietly: a site without Barba still
      // works because ready(boot) above already ran.
      if (++tries < 60) window.setTimeout(reg, 200);
    }
    reg();
  })();

  /* Last-resort safety net. If a transition ever finishes without `afterEnter`
     running (hook registered too late, transition error, unexpected Barba
     version), a container full of `opacity:0` content must never be left on
     screen. This watches the Barba wrapper for a replaced container and, if
     anything inside it is still unrevealed shortly after, boots again. */
  (function watchContainer() {
    if (!('MutationObserver' in window)) return;
    var wrapper = document.querySelector('[data-barba="wrapper"]') || document.body;
    if (!wrapper) return;
    var t = null;
    new MutationObserver(function (records) {
      var sawContainer = false;
      for (var i = 0; i < records.length; i++) {
        var added = records[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n.nodeType !== 1) continue;
          if (n.matches && (n.matches('[data-barba="container"]') ||
              n.querySelector('[data-barba="container"]'))) {
            sawContainer = true;
          }
        }
      }
      if (!sawContainer) return;
      if (t) window.clearTimeout(t);
      t = window.setTimeout(function () {
        if (document.querySelector('.nx-reveal:not(.is-visible), .nx-reveal-child:not(.is-visible)')) {
          boot();
        }
      }, 400);
    }).observe(wrapper, { childList: true, subtree: true });
  })();

  // If the page was restored from the back/forward cache mid-animation.
  window.addEventListener('pageshow', function (e) { if (e.persisted) revealAll(); });
})();
