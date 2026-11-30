// WOD Reps: tap the middle of the screen = +1 rep, and the whole screen changes color.
// "SIGUIENTE" saves the exercise to the WOD log and starts the next one at 0.
// The WOD is saved on the watch (storage), so closing the app doesn't lose it.
// Note: don't name a method `render`, the lite framework uses that name (calling it throws TypeError).

import bridge from '../../common/bridge.js';

var COLORS = 12;          // background 0 = black (0 reps), 1..11 = colors that cycle with each rep
var MAX_REPS = 999;
var ROWS = 6;

var TEXT = {
    es: { exercise: 'EJERCICIO', reps: 'REPS', next: 'SIGUIENTE', back: 'VOLVER', reset: 'RESET', sure: '¿SEGURO?',
          none: 'Sin ejercicios', row: 'Ejercicio', one: 'EJERCICIO', many: 'EJERCICIOS', total: 'TOTAL', unit: 'reps' },
    en: { exercise: 'EXERCISE', reps: 'REPS', next: 'NEXT', back: 'BACK', reset: 'RESET', sure: 'SURE?',
          none: 'No exercises yet', row: 'Exercise', one: 'EXERCISE', many: 'EXERCISES', total: 'TOTAL', unit: 'reps' }
};
var lang = '';            // '' until the user picks one on the first launch
function t() { return TEXT[lang] || TEXT.es; }

var wod = { reps: 0, ex: 1, log: [], lastPress: 0, resetArmedAt: 0 };
var vm = null;

// Dev log: sent to the iPhone (HuaSideload prints it on the Mac as [watchlog]); errors also show on screen
function dlog(text) {
    try { bridge.send({ t: 'log', m: String(text).substring(0, 300) }); } catch (e) {}
}
function guard(name, fn) {
    try { fn(); } catch (e) {
        var msg = name + ': ' + (e && e.message ? e.message : String(e));
        dlog('ERROR ' + msg);
        try { if (vm) { vm.errText = msg; } } catch (e2) {}
    }
}

function system(name) {
    try { return requireModule(name); } catch (e) { return null; }
}
function keepScreenOn(value) {
    var brightness = system('@system.brightness');
    try { brightness.setKeepScreenOn({ keepScreenOn: value }); } catch (e) {}
}
function buzz() {
    var vibrator = system('@system.vibrator');
    try { vibrator.vibrate({ mode: 'short' }); } catch (e) {}
}

// Saved as "reps|exercise|r1,r2,r3"
function save() {
    var storage = system('@system.storage');
    try { storage.set({ key: 'wod', value: wod.reps + '|' + wod.ex + '|' + wod.log.join(',') }); } catch (e) {}
}
function load(done) {
    var storage = system('@system.storage');
    try {
        storage.get({
            key: 'wod',
            default: '',
            success: function (value) {
                var parts = String(value || '').split('|');
                if (parts.length === 3) {
                    wod.reps = parseInt(parts[0], 10) || 0;
                    wod.ex = parseInt(parts[1], 10) || 1;
                    wod.log = [];
                    if (parts[2] !== '') {
                        var items = parts[2].split(',');
                        for (var i = 0; i < items.length; i++) { wod.log.push(parseInt(items[i], 10) || 0); }
                    }
                }
                done();
            },
            fail: function () { done(); }
        });
    } catch (e) { done(); }
}

function loadLang(done) {
    var storage = system('@system.storage');
    try {
        storage.get({
            key: 'lang',
            default: '',
            success: function (value) { lang = value === 'en' || value === 'es' ? value : ''; done(); },
            fail: function () { done(); }
        });
    } catch (e) { done(); }
}
function saveLang() {
    var storage = system('@system.storage');
    try { storage.set({ key: 'lang', value: lang }); } catch (e) {}
}

function touchPoint(event) {
    if (!event) { return null; }
    if (event.globalX !== undefined) { return { x: event.globalX, y: event.globalY }; }
    if (event.point) { return { x: event.point.x, y: event.point.y }; }
    if (event.touches && event.touches[0]) { return { x: event.touches[0].globalX, y: event.touches[0].globalY }; }
    return null;
}

function colorFor(reps) {
    return reps === 0 ? 0 : 1 + (reps - 1) % (COLORS - 1);
}

export default {
    data: {
        showCount: false,
        showLog: false,
        showLang: false,
        langCode: 'ES',
        tReps: 'REPS', tNext: 'SIGUIENTE', tBack: 'VOLVER',
        color0: true, color1: false, color2: false, color3: false, color4: false, color5: false,
        color6: false, color7: false, color8: false, color9: false, color10: false, color11: false,
        exText: 'EJERCICIO 1',
        bigOn: true, bigTwo: false, smallOn: false,
        big0: '/common/images/b0.png', big1: '/common/images/b0.png',
        small0: '/common/images/s0.png', small1: '/common/images/s0.png', small2: '/common/images/s0.png',
        countText: '',
        name0: '', name1: '', name2: '', name3: '', name4: '', name5: '',
        reps0: '', reps1: '', reps2: '', reps3: '', reps4: '', reps5: '',
        totalText: '0',
        resetText: 'RESET',
        resetIdle: false,
        resetArmed: false,
        errText: ''
    },

    onInit() {
        var self = this;
        vm = this;
        this.view = 'count';
        loadLang(function () {
            if (!lang) { self.view = 'lang'; }
            load(function () { guard('load', function () { self.refresh(); }); });
        });
    },

    onShow() {
        keepScreenOn(true);
        setTimeout(function () {
            bridge.start(function () {});
            setTimeout(function () { dlog('boot reps=' + wod.reps + ' ex=' + wod.ex + ' log=' + wod.log.join(',')); }, 1500);
        }, 800);
    },

    onDestroy() {
        keepScreenOn(false);
    },

    press(event) {
        wod.lastPress = Date.now();
        this.act(event);
    },

    // Some watches only send click: use it when no touchstart came just before
    tap(event) {
        if (Date.now() - wod.lastPress < 500) { return; }
        this.act(event);
    },

    act(event) {
        var self = this;
        guard('act', function () { self.route(touchPoint(event)); });
    },

    route(p) {
        if (!p) { return; }
        if (this.view === 'lang') {
            if (p.y >= 130 && p.y < 250) { this.pickLang('es'); } else if (p.y >= 250 && p.y < 380) { this.pickLang('en'); }
        } else if (this.view === 'count') {
            if (p.y < 80) {
                if (p.x > 270) { this.openLog(); }
            } else if (p.y >= 368) {
                if (p.x < 142) { this.minusOne(); } else { this.nextExercise(); }
            } else {
                this.plusOne();
            }
        } else if (p.y < 80) {
            if (p.x > 270) { this.view = 'lang'; this.refresh(); }
        } else if (p.y >= 380) {
            if (p.x < 204) { this.closeLog(); } else { this.resetPressed(); }
        }
    },

    pickLang(code) {
        lang = code;
        saveLang();
        buzz();
        this.view = 'count';
        this.refresh();
    },

    plusOne() {
        if (wod.reps >= MAX_REPS) { return; }
        wod.reps = wod.reps + 1;
        buzz();
        save();
        this.refresh();
    },

    minusOne() {
        if (wod.reps > 0) {
            wod.reps = wod.reps - 1;
            save();
            this.refresh();
        }
    },

    nextExercise() {
        wod.log.push(wod.reps);
        wod.ex = wod.ex + 1;
        wod.reps = 0;
        buzz();
        save();
        this.refresh();
    },

    openLog() {
        wod.resetArmedAt = 0;
        this.view = 'log';
        this.refresh();
    },

    closeLog() {
        this.view = 'count';
        this.refresh();
    },

    // RESET needs two taps within 3 s, so a sweaty tap doesn't wipe the WOD
    resetPressed() {
        var now = Date.now();
        if (wod.resetArmedAt && now - wod.resetArmedAt < 3000) {
            wod.reps = 0;
            wod.ex = 1;
            wod.log = [];
            wod.resetArmedAt = 0;
            buzz();
            save();
            this.view = 'count';
        } else {
            wod.resetArmedAt = now;
            var self = this;
            setTimeout(function () { guard('reset-timeout', function () { self.refresh(); }); }, 3100);
        }
        this.refresh();
    },

    refresh() {
        var counting = this.view === 'count';
        var tx = t();
        this.showCount = counting;
        this.showLog = this.view === 'log';
        this.showLang = this.view === 'lang';
        this.langCode = lang === 'en' ? 'EN' : 'ES';
        this.tReps = tx.reps;
        this.tNext = tx.next;
        this.tBack = tx.back;
        var shown = counting ? colorFor(wod.reps) : 0;
        for (var k = 0; k < COLORS; k++) { this['color' + k] = k === shown; }

        if (!counting) {
            this.bigOn = false;
            this.smallOn = false;
        }
        if (!this.showLog) {
            this.resetIdle = false;
            this.resetArmed = false;
        }
        if (this.showLang) { return; }
        if (counting) {
            this.exText = tx.exercise + ' ' + wod.ex;
            this.drawNumber(wod.reps);
            return;
        }

        var total = 0;
        for (var i = 0; i < wod.log.length; i++) { total = total + wod.log[i]; }
        // The last 6 exercises (the screen doesn't scroll)
        var first = wod.log.length > ROWS ? wod.log.length - ROWS : 0;
        for (var row = 0; row < ROWS; row++) {
            var idx = first + row;
            var has = idx < wod.log.length;
            this['name' + row] = has ? tx.row + ' ' + (idx + 1) : '';
            this['reps' + row] = has ? String(wod.log[idx]) : '';
        }
        if (wod.log.length === 0) { this.name0 = tx.none; }
        this.countText = tx.total + ' · ' + wod.log.length + ' ' + (wod.log.length === 1 ? tx.one : tx.many);
        this.totalText = total + ' ' + tx.unit;
        var armed = wod.resetArmedAt && Date.now() - wod.resetArmedAt < 3000;
        this.resetText = armed ? tx.sure : tx.reset;
        this.resetArmed = !!armed;
        this.resetIdle = !armed;
    },

    // 1-2 digits: big images (172 px wide); 3 digits: smaller ones so all three fit the 408 px screen
    drawNumber(n) {
        var text = String(n);
        var counting = this.view === 'count';
        var big = text.length < 3;
        this.bigOn = counting && big;
        this.smallOn = counting && !big;
        if (big) {
            this.bigTwo = text.length === 2;
            this.big0 = '/common/images/b' + text.charAt(0) + '.png';
            this.big1 = '/common/images/b' + text.charAt(text.length - 1) + '.png';
        } else {
            this.small0 = '/common/images/s' + text.charAt(0) + '.png';
            this.small1 = '/common/images/s' + text.charAt(1) + '.png';
            this.small2 = '/common/images/s' + text.charAt(2) + '.png';
        }
    }
};
