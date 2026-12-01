"use client";
import * as React from "react";
import { createPortal } from "react-dom";
import { PIKA } from "@campus/core/icons";
import { STATUS } from "@campus/core/ui";

  var R = React, h = R.createElement, useState = R.useState, useId = R.useId, useRef = R.useRef, useEffect = R.useEffect, Fragment = R.Fragment;
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function rest(p, keys) { var o = {}; for (var k in p) if (keys.indexOf(k) < 0) o[k] = p[k]; return o; }

  var DOT = { fill: 'currentColor', stroke: 'none', 'data-dot': '' };
  function P(d, x) { return ['path', Object.assign({ d: d }, x || {})]; }
  function C(a, b, r, x) { return ['circle', Object.assign({ cx: a, cy: b, r: r }, x || {})]; }
  function Q(x, y, w, hh, rx) { return ['rect', { x: x, y: y, width: w, height: hh, rx: rx }]; }

  var ICONS = {
    home: [P('M4 10.5 12 4l8 6.5V19a2 2 0 0 1-2 2h-3.5v-6h-5v6H6a2 2 0 0 1-2-2z')],
    calendar: [Q(3.5, 5, 17, 15.5, 3), P('M3.5 10h17M8 3v4M16 3v4')],
    clock: [C(12, 12, 8.5), P('M12 7.5V12l3 2')],
    bell: [P('M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z'), P('M10 20.5a2 2 0 0 0 4 0')],
    search: [C(11, 11, 6.5), P('m20 20-4.2-4.2')],
    filter: [P('M4 7h16M7 12h10M10 17h4')],
    sliders: [P('M4 7h9M17 7h3M4 17h3M11 17h9'), C(15, 7, 2), C(9, 17, 2)],
    plus: [P('M12 5v14M5 12h14')],
    minus: [P('M5 12h14')],
    check: [P('m5 12.5 4.5 4.5L19 7.5')],
    x: [P('M6.5 6.5l11 11M17.5 6.5l-11 11')],
    'chevron-right': [P('m9.5 6 6 6-6 6')],
    'chevron-left': [P('m14.5 6-6 6 6 6')],
    'chevron-down': [P('m6 9.5 6 6 6-6')],
    'chevron-up': [P('m6 14.5 6-6 6 6')],
    'arrow-right': [P('M5 12h14M13.5 6.5 19 12l-5.5 5.5')],
    'arrow-left': [P('M19 12H5M10.5 6.5 5 12l5.5 5.5')],
    more: [C(6, 12, 1.4, DOT), C(12, 12, 1.4, DOT), C(18, 12, 1.4, DOT)],
    user: [C(12, 8, 4), P('M4.5 20.5a7.5 7.5 0 0 1 15 0')],
    users: [C(9, 8.5, 3.5), P('M2.5 20a6.5 6.5 0 0 1 13 0'), P('M15.5 5a3.5 3.5 0 0 1 0 7M17.5 14.2A6.5 6.5 0 0 1 21.5 20')],
    book: [P('M5 5.5A2.5 2.5 0 0 1 7.5 3H19v14H7.5A2.5 2.5 0 0 0 5 19.5z'), P('M5 19.5A2.5 2.5 0 0 0 7.5 22H19v-5'), P('M9 7.5h6')],
    cap: [P('M2.5 9.5 12 5l9.5 4.5L12 14z'), P('M6.5 11.5v4.5c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3v-4.5'), P('M21.5 9.5v5')],
    bus: [Q(5, 3.5, 14, 15, 3), P('M5 11.5h14M8 18.5V21M16 18.5V21M9.5 6.5h5'), C(8.5, 15, 1.1, DOT), C(15.5, 15, 1.1, DOT)],
    wallet: [P('M17 7V5.5A1.5 1.5 0 0 0 15.5 4H6a2 2 0 0 0-2 2'), Q(4, 7, 16, 13, 2.5), C(16, 13.5, 1.2, DOT)],
    megaphone: [P('M4 10v4a1 1 0 0 0 1 1h2.5l8.5 4.5v-15L7.5 9H5a1 1 0 0 0-1 1z'), P('M19 9.5a3.5 3.5 0 0 1 0 5M8.5 15.5l1 4.5h2.5l-.8-3.4')],
    message: [P('M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 17 17h-7l-5.5 3.5z')],
    send: [P('M4.5 11.5 20 4.5l-6 15.5-2.8-6.2z'), P('m11.2 13.8 3.3-3.3')],
    ticket: [P('M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5V10a2 2 0 0 0 0 4v2.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5V14a2 2 0 0 0 0-4z'), P('M14.5 6.5v2M14.5 11v2M14.5 15.5v2')],
    clipboard: [Q(5, 4.5, 14, 16.5, 2.5), P('M9 4.5V3.5h6v1'), P('m9 13 2 2 4-4.5')],
    file: [P('M6.5 3H14l5 5v11.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3z'), P('M14 3v5h5')],
    chart: [P('M5 20V11.5M12 20V5M19 20v-6M3.5 20h17')],
    grid: [Q(4, 4, 6.5, 6.5, 1.8), Q(13.5, 4, 6.5, 6.5, 1.8), Q(4, 13.5, 6.5, 6.5, 1.8), Q(13.5, 13.5, 6.5, 6.5, 1.8)],
    menu: [P('M4 7h16M4 12h16M4 17h16')],
    edit: [P('M4.5 19.5h4l10.2-10.2a2.1 2.1 0 0 0-3-3L5.5 16.5z'), P('m14.2 7.8 3 3')],
    trash: [P('M4.5 7h15M10 11v6M14 11v6M6.5 7l.9 12a1.5 1.5 0 0 0 1.5 1.5h6.2a1.5 1.5 0 0 0 1.5-1.5l.9-12M9.5 7V4.5h5V7')],
    info: [C(12, 12, 8.5), P('M12 11v5'), C(12, 8, 1, DOT)],
    alert: [P('M10.3 4.6 3.2 17a2 2 0 0 0 1.7 3h14.2a2 2 0 0 0 1.7-3L13.7 4.6a2 2 0 0 0-3.4 0z'), P('M12 10v3.5'), C(12, 16.5, 1, DOT)],
    'check-circle': [C(12, 12, 8.5), P('m8.5 12.2 2.4 2.4 4.6-5')],
    'x-circle': [C(12, 12, 8.5), P('m9.5 9.5 5 5M14.5 9.5l-5 5')],
    lock: [Q(5, 10.5, 14, 10, 2.5), P('M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5')],
    eye: [P('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z'), C(12, 12, 3)],
    sort: [P('M8 4.5v15M4.5 16 8 19.5l3.5-3.5M16 19.5v-15M12.5 8 16 4.5 19.5 8')],
    download: [P('M12 4v11M7 10.5l5 5 5-5M5 20h14')],
    upload: [P('M12 16V5M7 9.5l5-5 5 5M5 20h14')],
    pin: [P('M12 21s-6.5-5.8-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21z'), C(12, 10, 2.3)],
    phone: [P('M6 3.5h3l1.7 4.3-2.2 1.4a10.5 10.5 0 0 0 6.3 6.3l1.4-2.2 4.3 1.7v3a1.5 1.5 0 0 1-1.5 1.5A16.5 16.5 0 0 1 4.5 5 1.5 1.5 0 0 1 6 3.5z')],
    star: [P('m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z')],
    logout: [P('M14 4.5h3.5A1.5 1.5 0 0 1 19 6v12a1.5 1.5 0 0 1-1.5 1.5H14M10 16l-4-4 4-4M6 12h10')],
    camera: [P('M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1.4-2h5.6l1.4 2h2.3A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z'), C(12, 12.5, 3.3)],
    leaf: [P('M5 19c0-8 5-13.5 14-14 .5 9-5 14-13 14z'), P('M5 19c3-4 6-6.5 9-8')],
    route: [C(6, 18, 2.2), C(18, 6, 2.2), P('M8 18h7.5a3 3 0 0 0 0-6h-7a3 3 0 0 1 0-6H16')],
    shield: [P('M12 3.5 5 6v5.5c0 4.5 3 7.7 7 9 4-1.3 7-4.5 7-9V6z'), P('m9 12 2.2 2.2L15.5 10')],
    settings: [C(12, 12, 3), P('M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7')],
    sun: [C(12, 12, 4), P('M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4')],
    moon: [P('M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z')],
    monitor: [Q(3, 4.5, 18, 12.5, 2.5), P('M9 21h6M12 17v4')],
    mail: [Q(3.5, 5.5, 17, 13, 2.5), P('m4.5 7.5 7.5 5.5 7.5-5.5')],
    building: [P('M4.5 21V5a1.5 1.5 0 0 1 1.5-1.5h8A1.5 1.5 0 0 1 15.5 5v16M15.5 9.5H18a1.5 1.5 0 0 1 1.5 1.5v10M3 21h18M8 7.5h4M8 11h4M8 14.5h4'), P('M10 21v-3')],
    layers: [P('M12 3.5 21 8l-9 4.5L3 8z'), P('m3 12 9 4.5 9-4.5M3 16l9 4.5 9-4.5')],
    door: [P('M6 21V4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21M3.5 21h17'), C(14.5, 12, 1, DOT)],
    heart: [P('M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z')],
    award: [C(12, 9, 5.5), P('M8.5 13.3 7 21l5-2.8 5 2.8-1.5-7.7')],
    idcard: [Q(3, 5, 18, 14, 2.5), C(8.5, 11, 2), P('M5.5 16a3 3 0 0 1 6 0M14 10h4M14 13.5h3')],
    login: [P('M10 4.5H6.5A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5H10M14 16l4-4-4-4M18 12H8')],
    sparkle: [P('M12 3.5c.6 4.2 2.6 6.2 6.8 6.8-4.2.6-6.2 2.6-6.8 6.8-.6-4.2-2.6-6.2-6.8-6.8 4.2-.6 6.2-2.6 6.8-6.8z')],
    refresh: [P('M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v4.5H15')],
    link: [P('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1')],
    copy: [Q(8.5, 8.5, 12, 12, 2.5), P('M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5')],
    printer: [P('M7 8.5V3.5h10v5M7 17.5H5.5A1.5 1.5 0 0 1 4 16v-6a1.5 1.5 0 0 1 1.5-1.5h13A1.5 1.5 0 0 1 20 10v6a1.5 1.5 0 0 1-1.5 1.5H17'), Q(7, 14, 10, 6.5, 1)],
    swap: [P('M7 4.5 3.5 8 7 11.5M3.5 8h13M17 12.5l3.5 3.5-3.5 3.5M20.5 16h-13')],
    'arrow-up-right': [P('M7 17 17 7M8.5 7H17v8.5')],
    trend: [P('M3.5 17 9 11.5l4 4 7.5-8M15 7.5h5.5V13')],
    flag: [P('M5 21V4.5M5 4.5h11l-2 4 2 4H5')],
    keyboard: [Q(2.5, 6, 19, 12, 2.5), P('M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8')],
    image: [Q(3.5, 4.5, 17, 15, 2.5), C(9, 9.5, 1.8), P('m4 17.5 5-5 4 4 2.5-2.5 4.5 4.5')],
    sidebar: [Q(4, 5, 16, 14, 2.5), P('M9.5 5v14')],
    command: [P('M9 6.5A2.5 2.5 0 1 0 6.5 9H9zM15 6.5A2.5 2.5 0 1 1 17.5 9H15zM9 17.5A2.5 2.5 0 1 1 6.5 15H9zM15 17.5a2.5 2.5 0 1 0 2.5-2.5H15zM9 9h6v6H9z')]
  };

  function Icon(p) {
    var els = ICONS[p.name] || [], size = p.size || 24, pika = PIKA[p.name];
    return h('svg', {
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: pika ? 1.75 : 1.5,
      dangerouslySetInnerHTML: pika ? { __html: pika } : undefined,
      strokeLinecap: 'round', strokeLinejoin: 'round', className: cx('cp-icon', p.selected && 'is-selected', p.className), style: p.style,
      role: p.label ? 'img' : undefined, 'aria-label': p.label, 'aria-hidden': p.label ? undefined : true
    }, pika ? undefined : els.map(function (e, i) { return h(e[0], Object.assign({ key: i }, e[1])); }));
  }
  Icon.names = Object.keys(ICONS);

  var MOD = {
    attendance: { tone: 'attendance', glyph: 'clipboard', c: ['#73e89a', '#1abc50', '#158e3e', '#095322'] },
    academics: { tone: 'academics', glyph: 'cap', c: ['#62b2f8', '#2a96f4', '#0b70d5', '#08529b'] },
    timetable: { tone: 'academics', glyph: 'calendar', c: ['#62b2f8', '#2a96f4', '#0b70d5', '#08529b'] },
    homework: { tone: 'academics', glyph: 'book', c: ['#62b2f8', '#2a96f4', '#0b70d5', '#08529b'] },
    exams: { tone: 'academics', glyph: 'file', c: ['#62b2f8', '#2a96f4', '#0b70d5', '#08529b'] },
    fees: { tone: 'fees', glyph: 'wallet', c: ['#f9b8b8', '#ee7373', '#da572f', '#ad401f'] },
    notices: { tone: 'notices', glyph: 'megaphone', c: ['#f566d8', '#f42acc', '#d110aa', '#9c1180'] },
    messages: { tone: 'notices', glyph: 'message', c: ['#f566d8', '#f42acc', '#d110aa', '#9c1180'] },
    events: { tone: 'notices', glyph: 'ticket', c: ['#f566d8', '#f42acc', '#d110aa', '#9c1180'] },
    transport: { tone: 'transport', glyph: 'bus', c: ['#f4e89a', '#e4d33a', '#b8a91e', '#847915'] }
  };
  var FONT = "Be Vietnam Pro, system-ui, sans-serif";
  function defs(id, c) {
    return '<defs><linearGradient id="' + id + 'a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient>' +
      '<linearGradient id="' + id + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6eaf0"/></linearGradient>' +
      '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c[1] + '"/><stop offset="1" stop-color="' + c[2] + '"/></linearGradient></defs>';
  }
  var SHEEN = 'stroke="#ffffff" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round" fill="none"';
  var ART = {
    attendance: function (i, c) { return '<rect x="12" y="11" width="40" height="48" rx="9" fill="' + c[2] + '"/><rect x="12" y="8" width="40" height="48" rx="9" fill="url(#' + i + 'a)"/><rect x="18" y="16" width="28" height="34" rx="5" fill="url(#' + i + 'p)"/><rect x="24" y="4.5" width="16" height="9" rx="4.5" fill="' + c[3] + '"/><rect x="24" y="3" width="16" height="8" rx="4" fill="#eef1f5"/><path d="M24.5 33.5l5 5 10.5-11" stroke="' + c[1] + '" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 13c1.5-1.6 3.6-2.3 6-2.4" ' + SHEEN + '/>'; },
    academics: function (i, c) { return '<path d="M16 29v12c0 4.4 7.2 8 16 8s16-3.6 16-8V29z" fill="url(#' + i + 's)"/><path d="M32 16 59 28 32 40 5 28z" fill="' + c[3] + '"/><path d="M32 13 59 25 32 37 5 25z" fill="url(#' + i + 'a)"/><ellipse cx="32" cy="25" rx="3.6" ry="2.1" fill="' + c[3] + '"/><path d="M32 25 50 30.5v11" stroke="#e4d33a" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="50" cy="44" r="3.8" fill="#e4d33a"/><path d="M13 24.2 29.5 16.8" ' + SHEEN + '/>'; },
    timetable: function (i, c) {
      var g = '', xs = [17, 25.5, 34, 42.5], ys = [31, 39.5, 48];
      ys.forEach(function (y, r) { xs.forEach(function (x, k) { var hot = r === 1 && k === 2; g += '<rect x="' + x + '" y="' + y + '" width="5.5" height="5.5" rx="1.8" fill="' + (hot ? c[1] : '#d7dde5') + '"/>'; }); });
      return '<rect x="9" y="14" width="46" height="45" rx="10" fill="' + c[2] + '"/><rect x="9" y="10" width="46" height="45" rx="10" fill="url(#' + i + 'p)"/><path d="M9 20a10 10 0 0 1 10-10h26a10 10 0 0 1 10 10v5H9z" fill="url(#' + i + 'a)"/>' + g + '<rect x="19" y="5" width="5" height="11" rx="2.5" fill="' + c[3] + '"/><rect x="40" y="5" width="5" height="11" rx="2.5" fill="' + c[3] + '"/><path d="M14 19c.8-2.6 2.6-4 5-4.3" ' + SHEEN + '/>';
    },
    homework: function (i, c) { return '<rect x="10" y="12" width="34" height="46" rx="7" fill="' + c[2] + '"/><rect x="10" y="9" width="34" height="46" rx="7" fill="url(#' + i + 'a)"/><rect x="16" y="9" width="2.5" height="46" fill="' + c[3] + '" opacity=".35"/><rect x="22" y="17" width="16" height="10" rx="3" fill="#ffffff" opacity=".92"/><path d="M13 14c.6-1.7 1.8-2.6 3.3-2.8" ' + SHEEN + '/><g transform="rotate(32 47 34)"><rect x="42.5" y="15" width="9" height="33" rx="2" fill="#e4d33a"/><rect x="47" y="15" width="4.5" height="33" fill="#b8a91e"/><rect x="42.5" y="10.5" width="9" height="6.5" rx="2.5" fill="#f9b8b8"/><rect x="42.5" y="15" width="9" height="2.5" fill="#d7dde5"/><path d="M42.5 48h9L47 57z" fill="#f2b09c"/><path d="M45.4 54h3.2L47 57z" fill="#131316"/></g>'; },
    exams: function (i, c) { var p = 'M16 9h23l11 11v34a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5V14a5 5 0 0 1 5-5z'; return '<path d="' + p + '" fill="' + c[2] + '" transform="translate(0 3)"/><path d="' + p + '" fill="url(#' + i + 'p)"/><path d="M39 9v8a3 3 0 0 0 3 3h8z" fill="#cdd4de"/><text x="30" y="43" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="19" fill="' + c[2] + '">A+</text><rect x="18" y="48" width="24" height="3" rx="1.5" fill="#d7dde5"/><circle cx="46" cy="48" r="7" fill="url(#' + i + 'a)"/><path d="M43 48l2 2 4-4.2" stroke="#ffffff" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; },
    fees: function (i, c) { return '<path d="M5 44v5c0 3.3 8 6 18 6s18-2.7 18-6v-5z" fill="' + c[2] + '"/><ellipse cx="23" cy="44" rx="18" ry="6" fill="url(#' + i + 'a)"/><path d="M5 36v5c0 3.3 8 6 18 6s18-2.7 18-6v-5z" fill="' + c[2] + '"/><ellipse cx="23" cy="36" rx="18" ry="6" fill="url(#' + i + 'a)"/><ellipse cx="23" cy="36" rx="11" ry="3.4" fill="none" stroke="' + c[3] + '" stroke-opacity=".3" stroke-width="1.5"/><circle cx="45" cy="30" r="15" fill="' + c[3] + '"/><circle cx="42" cy="30" r="15" fill="url(#' + i + 'a)"/><circle cx="42" cy="30" r="10.5" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="2"/><text x="42" y="36" text-anchor="middle" font-family="' + FONT + '" font-weight="700" font-size="17" fill="' + c[3] + '">₹</text><path d="M31.5 24.5a12.5 12.5 0 0 1 7.5-6.5" ' + SHEEN + '/>'; },
    notices: function (i, c) { return '<path d="M15 27 44 13v40L15 39z" fill="' + c[3] + '" transform="translate(0 3)"/><path d="M15 27 44 13v40L15 39z" fill="url(#' + i + 'a)"/><ellipse cx="44" cy="33" rx="6.5" ry="20" fill="' + c[2] + '"/><ellipse cx="44.5" cy="33" rx="3.8" ry="16" fill="' + c[3] + '"/><rect x="7" y="25.5" width="11" height="15" rx="4.5" fill="' + c[1] + '"/><path d="M20 39l3.2 12.2a3 3 0 0 0 2.9 2.3h2.6a2 2 0 0 0 1.9-2.6L27.5 41z" fill="' + c[2] + '"/><path d="M54.5 22.5l4.5-3.5M56 33h5.5M54.5 43.5l4.5 3.5" stroke="' + c[1] + '" stroke-width="3" stroke-linecap="round"/><path d="M19 26.5 39 17" ' + SHEEN + '/>'; },
    messages: function (i, c) { return '<rect x="24" y="8" width="32" height="24" rx="12" fill="' + c[0] + '" opacity=".75"/><path d="M48 30l6 8-1-10z" fill="' + c[0] + '" opacity=".75"/><rect x="8" y="22" width="38" height="28" rx="14" fill="' + c[3] + '" transform="translate(0 3)"/><rect x="8" y="22" width="38" height="28" rx="14" fill="url(#' + i + 'a)"/><path d="M13 46l-4 11 13-7z" fill="' + c[1] + '"/><circle cx="18.5" cy="36" r="3" fill="#ffffff"/><circle cx="27" cy="36" r="3" fill="#ffffff"/><circle cx="35.5" cy="36" r="3" fill="#ffffff"/><path d="M14 28c1.5-2 3.6-3 6-3.2" ' + SHEEN + '/>'; },
    events: function (i, c) { var p = 'M10 20a4 4 0 0 1 4-4h36a4 4 0 0 1 4 4v6.5a5.5 5.5 0 0 0 0 11V44a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4v-6.5a5.5 5.5 0 0 0 0-11z'; return '<g transform="rotate(-12 32 32)"><path d="' + p + '" fill="' + c[3] + '" transform="translate(0 3)"/><path d="' + p + '" fill="url(#' + i + 'a)"/><path d="M41 19v26" stroke="#ffffff" stroke-opacity=".7" stroke-width="2" stroke-dasharray="3 3.5" stroke-linecap="round"/><path transform="translate(25.5 32)" d="M0-8.5 2.5-2.8l6.1.3-4.7 4 1.6 6L0 4.2-5.5 7.5l1.6-6-4.7-4 6.1-.3z" fill="#ffffff"/><path d="M14 21.5c.6-1.6 1.8-2.4 3.4-2.6" ' + SHEEN + '/></g>'; },
    transport: function (i, c) { return '<rect x="5.5" y="20" width="4.5" height="10" rx="2.2" fill="' + c[3] + '"/><rect x="54" y="20" width="4.5" height="10" rx="2.2" fill="' + c[3] + '"/><rect x="14" y="49" width="9.5" height="9" rx="3.5" fill="#1e1e20"/><rect x="40.5" y="49" width="9.5" height="9" rx="3.5" fill="#1e1e20"/><rect x="10" y="10" width="44" height="42" rx="11" fill="' + c[2] + '"/><rect x="10" y="7" width="44" height="42" rx="11" fill="url(#' + i + 'a)"/><rect x="21" y="10.5" width="22" height="4" rx="2" fill="#ffffff" opacity=".7"/><rect x="15" y="18" width="34" height="14" rx="4.5" fill="#26262b"/><path d="M19 30.5l10-11h5.5l-10 11z" fill="#ffffff" opacity=".16"/><rect x="10" y="36" width="44" height="3" fill="' + c[3] + '" opacity=".35"/><circle cx="18.5" cy="43" r="3.2" fill="#ffffff"/><circle cx="45.5" cy="43" r="3.2" fill="#ffffff"/><rect x="26" y="41" width="12" height="4" rx="2" fill="' + c[3] + '"/><path d="M13.5 13c.9-1.9 2.5-2.9 4.6-3.1" ' + SHEEN + '/>'; }
  };

  function ModuleIcon(p) {
    var m = MOD[p.name] || MOD.academics, size = p.size || 48, raw = useId(), id = 'm' + String(raw).replace(/[^a-zA-Z0-9]/g, '');
    if (p.flat || size < 32) {
      var w = p.well !== false;
      var g = h(Icon, { name: m.glyph, size: w ? Math.round(size * 0.55) : size });
      return w ? h('span', { className: cx('cp-well', 'cp-well--' + m.tone, p.className), style: { width: size, height: size, borderRadius: size >= 40 ? 12 : 8 }, role: p.label ? 'img' : undefined, 'aria-label': p.label, 'aria-hidden': p.label ? undefined : true }, g)
        : h('span', { className: 'cp-well--' + m.tone, style: { display: 'inline-flex', background: 'none' } }, g);
    }
    return h('svg', { width: size, height: size, viewBox: '0 0 64 64', className: cx('cp-icon', p.className), role: p.label ? 'img' : undefined, 'aria-label': p.label, 'aria-hidden': p.label ? undefined : true, dangerouslySetInnerHTML: { __html: defs(id, m.c) + ART[p.name in ART ? p.name : 'academics'](id, m.c) } });
  }
  ModuleIcon.names = Object.keys(MOD);
  ModuleIcon.tone = function (n) { return (MOD[n] || MOD.academics).tone; };

  function Spinner() { return h('span', { className: 'cp-spinner', 'aria-hidden': true }); }

  function Button(p) {
    var v = p.variant || 'primary', s = p.size || 'md';
    var o = rest(p, ['variant', 'size', 'block', 'icon', 'iconRight', 'loading', 'children', 'className']);
    return h('button', Object.assign({ type: 'button' }, o, {
      className: cx('cp-btn', 'cp-btn--' + v, s !== 'md' && 'cp-btn--' + s, p.block && 'cp-btn--block', p.loading && 'is-loading', p.className),
      'aria-busy': p.loading || undefined, disabled: p.disabled
    }),
      h('span', { className: 'cp-btn__label' }, p.icon && h(Icon, { name: p.icon, size: s === 'sm' ? 16 : 20 }), p.children, p.iconRight && h(Icon, { name: p.iconRight, size: s === 'sm' ? 16 : 20 })),
      p.loading && h('span', { className: 'cp-btn__spin' }, h(Spinner)));
  }

  function IconButton(p) {
    var o = rest(p, ['icon', 'label', 'variant', 'size', 'dot', 'className']);
    return h('button', Object.assign({ type: 'button', title: p.label }, o, { 'aria-label': p.label, className: cx('cp-iconbtn', p.variant && 'cp-iconbtn--' + p.variant, p.size === 'sm' && 'cp-iconbtn--sm', p.className) }),
      h(Icon, { name: p.icon, size: p.size === 'sm' ? 18 : 22 }), p.dot && h('span', { className: 'cp-dot', 'aria-hidden': true }));
  }

  function Chip(p) {
    var ctl = p.selected !== undefined, st = useState(!!p.defaultSelected), sel = ctl ? p.selected : st[0];
    return h('button', { type: 'button', 'aria-pressed': sel, className: cx('cp-chip', sel && 'is-selected', p.className), onClick: function (e) { if (!ctl) st[1](!sel); p.onClick && p.onClick(e); } },
      p.icon && h(Icon, { name: p.icon, size: 16 }), p.children, p.count != null && h('span', { className: 'cp-chip__count' }, p.count));
  }

  function SegmentedControl(p) {
    var opts = p.options || [], st = useState(p.defaultValue != null ? p.defaultValue : (opts[0] && opts[0].value)), val = p.value != null ? p.value : st[0];
    var idx = Math.max(0, opts.findIndex(function (o) { return o.value === val; }));
    return h('div', { className: cx('cp-seg', p.className), role: 'tablist', 'aria-label': p.label },
      h('span', { className: 'cp-seg__ind', 'aria-hidden': true, style: { width: 'calc((100% - 6px) / ' + opts.length + ')', transform: 'translateX(' + idx * 100 + '%)' } }),
      opts.map(function (o) {
        return h('button', { key: o.value, type: 'button', role: 'tab', 'aria-selected': o.value === val, className: cx('cp-seg__btn', o.value === val && 'is-active'), onClick: function () { st[1](o.value); p.onChange && p.onChange(o.value); } }, o.label);
      }));
  }

  function TextField(p) {
    var auto = useId(), id = p.id || 'f' + String(auto).replace(/[^a-zA-Z0-9]/g, ''), msg = p.error || p.hint;
    var o = rest(p, ['label', 'hint', 'error', 'icon', 'suffix', 'className', 'multiline']);
    return h('div', { className: cx('cp-field', p.error && 'is-error', p.className) },
      p.label && h('label', { className: 'cp-field__label', htmlFor: id }, p.label),
      h('div', { className: 'cp-field__box' }, p.icon && h(Icon, { name: p.icon, size: 20 }),
        h('input', Object.assign({}, o, { id: id, className: 'cp-field__input', 'aria-invalid': !!p.error || undefined, 'aria-describedby': msg ? id + 'm' : undefined })),
        p.suffix),
      msg && h('div', { className: 'cp-field__msg', id: id + 'm' }, p.error && h(Icon, { name: 'alert', size: 16 }), msg));
  }

  function SearchField(p) {
    var o = rest(p, ['shortcut', 'className']);
    return h('div', { className: cx('cp-field', 'cp-search', p.className), role: 'search' },
      h('div', { className: 'cp-field__box' }, h(Icon, { name: 'search', size: 20 }),
        h('input', Object.assign({ type: 'search', 'aria-label': p.placeholder || 'Search' }, o, { className: 'cp-field__input' })),
        p.shortcut && h('span', { className: 'cp-kbd', 'aria-hidden': true }, p.shortcut)));
  }

  function Select(p) {
    var auto = useId(), id = p.id || 's' + String(auto).replace(/[^a-zA-Z0-9]/g, '');
    var o = rest(p, ['label', 'hint', 'error', 'options', 'className', 'placeholder', 'onChange', 'value', 'defaultValue']), msg = p.error || p.hint;
    var opts = (p.options || []).map(function (op) { return typeof op === 'string' ? { value: op, label: op } : op; });
    if (p.placeholder) opts = [{ value: '', label: p.placeholder, muted: true }].concat(opts);
    var selRef = useRef(null), btnRef = useRef(null), popRef = useRef(null);
    var sOpen = useState(false), open = sOpen[0], setOpen = sOpen[1];
    var sCur = useState(p.value !== undefined ? p.value : (p.defaultValue !== undefined ? p.defaultValue : '')), cur = sCur[0], setCur = sCur[1];
    var sAct = useState(0), active = sAct[0], setActive = sAct[1];
    var sQ = useState(''), q = sQ[0], setQ = sQ[1];
    var sPos = useState(null), pos = sPos[0], setPos = sPos[1];
    var value = p.value !== undefined ? p.value : cur;
    var current = opts.filter(function (x) { return x.value === value; })[0];
    var searchable = opts.length > 8;
    var shown = q ? opts.filter(function (x) { return String(x.label).toLowerCase().indexOf(q.toLowerCase()) >= 0; }) : opts;

    function place() {
      var b = btnRef.current; if (!b) return;
      var r = b.getBoundingClientRect(), host = b.closest('[role=dialog]'), hr = host ? host.getBoundingClientRect() : { left: 0, top: 0 };
      var below = window.innerHeight - r.bottom - 16, above = r.top - 16, up = below < 220 && above > below;
      var max = Math.max(160, Math.min(320, up ? above : below));
      setPos({ host: host, left: r.left - hr.left, top: (up ? r.top - 6 : r.bottom + 6) - hr.top, width: Math.max(r.width, 180), max: max, up: up });
    }
    function show() { if (p.disabled) return; setQ(''); setActive(Math.max(0, opts.findIndex(function (x) { return x.value === value; }))); place(); setOpen(true); }
    function hide(focus) { setOpen(false); if (focus && btnRef.current) btnRef.current.focus(); }
    function pick(v) {
      var sel = selRef.current;
      if (sel && v !== sel.value) {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(sel, v);
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      }
      setCur(v); hide(true);
    }
    useEffect(function () {
      if (!open) return;
      function down(e) { if (popRef.current && popRef.current.contains(e.target)) return; if (btnRef.current && btnRef.current.contains(e.target)) return; hide(false); }
      function away(e) { if (popRef.current && e.target && popRef.current.contains(e.target)) return; hide(false); }
      document.addEventListener('pointerdown', down, true);
      window.addEventListener('resize', away); window.addEventListener('scroll', away, true);
      return function () { document.removeEventListener('pointerdown', down, true); window.removeEventListener('resize', away); window.removeEventListener('scroll', away, true); };
    }, [open]);
    useEffect(function () {
      if (!open || !popRef.current) return;
      var el = popRef.current.querySelector('[data-active=true]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
    }, [open, active]);
    useEffect(function () { if (open && searchable && popRef.current) { var i = popRef.current.querySelector('input'); if (i) i.focus(); } }, [open]);

    function key(e) {
      if (!open) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(shown.length - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, active - 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (shown[active]) pick(shown[active].value); }
      else if (e.key === 'Tab') hide(false);
    }

    var pop = open && pos && h('div', {
      ref: popRef, className: 'cp-select__pop', role: 'listbox', onKeyDown: key,
      style: { position: pos.host ? 'absolute' : 'fixed', left: pos.left, width: pos.width, maxHeight: pos.max, top: pos.up ? 'auto' : pos.top, bottom: pos.up ? (pos.host ? pos.host.getBoundingClientRect().height - pos.top : window.innerHeight - pos.top) : 'auto' }
    },
      searchable && h('div', { className: 'cp-select__search' }, h(Icon, { name: 'search', size: 16 }), h('input', { value: q, placeholder: 'Search', 'aria-label': 'Search options', onChange: function (e) { setQ(e.target.value); setActive(0); }, onKeyDown: key })),
      h('div', { className: 'cp-select__list' },
        shown.length === 0 && h('div', { className: 'cp-select__empty' }, 'Nothing matches'),
        shown.map(function (op, i) {
          var on = op.value === value;
          return h('div', { key: op.value, role: 'option', 'aria-selected': on, 'data-active': i === active, className: cx('cp-select__opt', on && 'is-on', op.muted && 'is-muted'), onPointerEnter: function () { setActive(i); }, onClick: function () { pick(op.value); } },
            h('span', null, op.label), on && h(Icon, { name: 'check', size: 16 }));
        })));

    return h('div', { className: cx('cp-field', p.error && 'is-error', p.className) },
      p.label && h('label', { className: 'cp-field__label', htmlFor: id, onClick: function () { if (btnRef.current) btnRef.current.focus(); } }, p.label),
      h('div', { className: 'cp-field__box cp-select__box' },
        h('select', Object.assign({}, o, { ref: selRef, tabIndex: -1, 'aria-hidden': true, className: 'cp-select__native', value: p.value, defaultValue: p.value === undefined ? p.defaultValue : undefined, onChange: p.onChange || function () {} }),
          opts.map(function (op) { return h('option', { key: op.value, value: op.value }, op.label); })),
        h('button', { type: 'button', id: id, ref: btnRef, className: cx('cp-select__btn', !current || current.muted ? 'is-empty' : ''), 'aria-haspopup': 'listbox', 'aria-expanded': open, 'aria-label': p['aria-label'], disabled: p.disabled, onClick: function () { open ? hide(false) : show(); }, onKeyDown: key },
          h('span', null, current ? current.label : (p.placeholder || 'Choose'))),
        h(Icon, { name: 'chevron-down', size: 20 })),
      pop && createPortal(pop, pos.host || document.body),
      msg && h('div', { className: 'cp-field__msg' }, p.error && h(Icon, { name: 'alert', size: 16 }), msg));
  }

  function Checkbox(p) {
    var o = rest(p, ['label', 'description', 'className', 'radio']);
    return h('label', { className: cx('cp-check', p.radio && 'cp-check--radio', p.className) },
      h('input', Object.assign({ type: p.radio ? 'radio' : 'checkbox' }, o)),
      h('span', { className: 'cp-check__box', 'aria-hidden': true }, !p.radio && h(Icon, { name: 'check', size: 14, style: { strokeWidth: 2.5 } })),
      (p.label || p.description) && h('span', null, p.label, p.description && h('span', { className: 'cp-check__desc' }, p.description)));
  }
  function Radio(p) { return h(Checkbox, Object.assign({}, p, { radio: true })); }

  function Switch(p) {
    var o = rest(p, ['label', 'className']);
    return h('label', { className: cx('cp-switch', p.className) }, h('span', null, p.label),
      h('input', Object.assign({ type: 'checkbox', role: 'switch' }, o)),
      h('span', { className: 'cp-switch__track', 'aria-hidden': true }, h('span', { className: 'cp-switch__thumb' })));
  }

  function OtpInput(p) {
    var n = p.length || 6, st = useState(Array(n).fill('')), vals = st[0], refs = useRef([]);
    function set(i, v) { var d = v.replace(/\D/g, ''); var nx = vals.slice(); if (d.length > 1) { d.slice(0, n - i).split('').forEach(function (ch, k) { nx[i + k] = ch; }); } else nx[i] = d; st[1](nx); var f = Math.min(n - 1, i + Math.max(1, d.length)); if (d && refs.current[f]) refs.current[f].focus(); if (p.onComplete && nx.join('').length === n) p.onComplete(nx.join('')); }
    return h('div', { className: cx('cp-otp', p.className), role: 'group', 'aria-label': p.label || 'One-time code' },
      vals.map(function (v, i) {
        return h('input', { key: i, ref: function (el) { refs.current[i] = el; }, className: 'cp-otp__cell', inputMode: 'numeric', autoComplete: i === 0 ? 'one-time-code' : 'off', maxLength: n, value: v, 'aria-label': 'Digit ' + (i + 1),
          onChange: function (e) { set(i, e.target.value); }, onKeyDown: function (e) { if (e.key === 'Backspace' && !vals[i] && i > 0) refs.current[i - 1].focus(); } });
      }));
  }

  function FileDrop(p) {
    var st = useState(false);
    return h('div', { className: p.className },
      h('label', { className: cx('cp-drop', st[0] && 'is-over'), onDragOver: function (e) { e.preventDefault(); st[1](true); }, onDragLeave: function () { st[1](false); }, onDrop: function (e) { e.preventDefault(); st[1](false); p.onFiles && p.onFiles(Array.from(e.dataTransfer.files)); } },
        h('input', { type: 'file', className: 'cp-sr', accept: p.accept, multiple: p.multiple, onChange: function (e) { p.onFiles && p.onFiles(Array.from(e.target.files)); } }),
        h(ModuleIcon, { name: 'exams', size: 40 }),
        h('span', { className: 'title3', style: { fontWeight: 600 } }, p.label || 'Upload documents'),
        h('span', { className: 'body3 cp-muted' }, p.hint || 'PDF or JPG, up to 10 MB')),
      p.files && p.files.length > 0 && h('div', { className: 'cp-filelist' }, p.files.map(function (f, i) {
        return h('div', { key: i, className: 'cp-file' }, h(Icon, { name: 'file', size: 20, style: { color: 'var(--text-secondary)' } }), h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, f.name), h('span', { className: 'cp-muted cp-num', style: { fontSize: 12 } }, f.size), p.onRemove && h(IconButton, { icon: 'x', label: 'Remove ' + f.name, size: 'sm', onClick: function () { p.onRemove(i); } }));
      })));
  }

  var TINTS = ['attendance', 'academics', 'fees', 'notices', 'transport'];
  function initials(n) { var w = String(n || '?').trim().split(/\s+/); return ((w[0] || '')[0] + ((w.length > 1 ? w[w.length - 1][0] : '') || '')).toUpperCase(); }
  function hash(s) { var x = 0; for (var i = 0; i < s.length; i++) x = (x * 31 + s.charCodeAt(i)) | 0; return Math.abs(x); }
  function Avatar(p) {
    var size = p.size || 40, t = TINTS[hash(p.name || '') % TINTS.length];
    var sc = { online: 'var(--success)', away: 'var(--warning)', absent: 'var(--error)' }[p.status];
    return h('span', { className: cx('cp-avatar', !p.src && 'cp-well--' + t, p.className), style: { width: size, height: size, fontSize: Math.round(size * 0.38), background: p.src ? undefined : 'var(--module-' + t + '-tint)', color: p.src ? undefined : 'var(--module-' + t + '-text)' }, role: 'img', 'aria-label': p.name },
      p.src ? h('img', { src: p.src, alt: '' }) : initials(p.name), sc && h('span', { className: 'cp-avatar__status', style: { background: sc } }));
  }
  function AvatarStack(p) {
    var max = p.max || 4, list = p.people || [], more = list.length - max;
    return h('span', { className: 'cp-stack', role: 'group', 'aria-label': list.length + ' people' },
      list.slice(0, max).map(function (n, i) { return h(Avatar, { key: i, name: n, size: p.size || 32 }); }),
      more > 0 && h('span', { className: 'cp-avatar', style: { width: p.size || 32, height: p.size || 32, fontSize: 12, background: 'var(--bg-secondary)', color: 'var(--text-secondary)' } }, '+' + more));
  }

  function Badge(p) { return h('span', { className: cx('cp-badge', p.tone && 'cp-badge--' + p.tone, p.className) }, p.children); }

  function StatusPill(p) {
    var s = STATUS[p.status] || ['neutral', 'info', p.status];
    return h('span', { className: cx('cp-pill', 'cp-pill--' + s[0], p.className) }, h(Icon, { name: s[1], size: 14, style: { strokeWidth: 2 } }), p.children || s[2]);
  }
  StatusPill.statuses = Object.keys(STATUS);

  function Tag(p) { return h('span', { className: cx('cp-tag', 'cp-tag--' + (p.module ? ModuleIcon.tone(p.module) : 'academics'), p.className) }, p.icon && h(Icon, { name: p.icon, size: 14 }), p.children); }

  function Card(p) {
    var as = p.as || (p.onClick ? 'button' : 'div');
    var o = rest(p, ['as', 'interactive', 'selected', 'variant', 'children', 'className']);
    return h(as, Object.assign({}, o, { type: as === 'button' ? 'button' : undefined, className: cx('cp-card', p.variant && 'cp-card--' + p.variant, (p.interactive || p.onClick) && 'cp-card--interactive', p.selected && 'is-selected', p.className) }), p.children);
  }

  function ListRow(p) {
    var as = p.onClick || p.href ? (p.href ? 'a' : 'button') : 'div';
    return h(as, { className: cx('cp-lrow', p.className), onClick: p.onClick, href: p.href, type: as === 'button' ? 'button' : undefined },
      p.leading, h('div', { className: 'cp-lrow__main' }, h('div', { className: 'cp-lrow__title' }, p.title), p.subtitle && h('div', { className: 'cp-lrow__sub' }, p.subtitle)),
      (p.trailing || p.chevron) && h('div', { className: 'cp-lrow__trail' }, p.trailing, p.chevron && h(Icon, { name: 'chevron-right', size: 18 })));
  }

  function StatTile(p) {
    return h(Card, { className: cx('cp-stat', p.className), onClick: p.onClick },
      h('div', { className: 'cp-stat__top' }, h('span', { className: 'cp-stat__label' }, p.label), p.module && h(ModuleIcon, { name: p.module, size: 32, flat: true })),
      h('div', null, h('span', { className: 'cp-stat__value' }, p.value, p.unit && h('span', { className: 'cp-stat__unit' }, p.unit)),
        p.delta && h('div', { className: cx('cp-stat__delta', p.deltaTone && 'cp-delta--' + p.deltaTone), style: p.deltaTone ? null : { color: 'var(--text-secondary)' } }, p.delta)));
  }

  function ProgressBar(p) {
    var v = Math.max(0, Math.min(100, p.value || 0));
    return h('div', { className: cx('cp-bar', p.className) },
      (p.label || p.showValue) && h('div', { className: 'cp-bar__head' }, h('span', null, p.label), h('span', { className: 'cp-num cp-muted' }, p.valueLabel || v + '%')),
      h('div', { className: 'cp-bar__track', role: 'progressbar', 'aria-valuenow': v, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': p.label },
        h('div', { className: cx('cp-bar__fill', p.tone && 'cp-fill--' + p.tone), style: { transform: 'scaleX(' + v / 100 + ')' } })));
  }

  function ProgressRing(p) {
    var size = p.size || 72, sw = p.stroke || Math.max(5, Math.round(size / 11)), r = (size - sw) / 2, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, p.value || 0));
    return h('span', { className: cx('cp-ring', p.className), style: { width: size, height: size }, role: 'img', 'aria-label': (p.label || 'Progress') + ' ' + v + '%' },
      h('svg', { width: size, height: size },
        h('circle', { className: 'cp-ring__track', cx: size / 2, cy: size / 2, r: r, fill: 'none', strokeWidth: sw }),
        h('circle', { className: cx('cp-ring__val', p.tone && 'cp-stroke--' + p.tone), cx: size / 2, cy: size / 2, r: r, fill: 'none', strokeWidth: sw, strokeLinecap: 'round', strokeDasharray: c, strokeDashoffset: c * (1 - v / 100) })),
      h('span', { className: 'cp-ring__label', style: { fontSize: Math.round(size * 0.24) } }, p.children != null ? p.children : v + '%'));
  }

  function Skeleton(p) {
    if (p.lines) return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 }, 'aria-hidden': true }, Array.from({ length: p.lines }).map(function (_, i) { return h('span', { key: i, className: 'cp-skel', style: { height: 12, width: i === p.lines - 1 ? '60%' : '100%' } }); }));
    return h('span', { 'aria-hidden': true, className: cx('cp-skel', p.className), style: { width: p.width || '100%', height: p.height || 16, borderRadius: p.circle ? '50%' : p.radius } });
  }

  function TabBar(p) {
    var st = useState(p.defaultActive || 0), a = p.active != null ? p.active : st[0];
    return h('nav', { className: cx('cp-tabbar', p.className), 'aria-label': 'Main' }, (p.items || []).map(function (it, i) {
      return h('button', { key: i, type: 'button', className: cx('cp-tab', i === a && 'is-active'), 'aria-current': i === a ? 'page' : undefined, onClick: function () { st[1](i); p.onChange && p.onChange(i); } },
        h(Icon, { name: it.icon, size: 24, selected: i === a }), it.label, it.badge != null && h(Badge, { tone: 'error' }, it.badge));
    }));
  }

  function Sidebar(p) {
    var st = useState(p.defaultActive || (p.sections && p.sections[0] && p.sections[0].items[0] && p.sections[0].items[0].label)), a = p.active != null ? p.active : st[0];
    return h('aside', { className: cx('cp-side', p.collapsed && 'is-collapsed', p.className) },
      h('div', { className: 'cp-side__brand' }, h('span', { className: 'cp-side__mark', 'aria-hidden': true }, (p.brand || 'C')[0]), h('span', { className: 'cp-side__label' }, p.brand || 'Campus')),
      (p.sections || []).map(function (s, si) {
        return h(Fragment, { key: si }, s.title && h('div', { className: 'cp-side__sec' }, s.title),
          s.items.map(function (it) {
            var on = it.label === a;
            return h('button', { key: it.label, type: 'button', title: p.collapsed ? it.label : undefined, className: cx('cp-side__item', on && 'is-active'), 'aria-current': on ? 'page' : undefined, onClick: function () { st[1](it.label); p.onChange && p.onChange(it.label); } },
              h(Icon, { name: it.icon, size: 20, selected: on }), h('span', { className: 'cp-side__label' }, it.label), it.badge != null && h(Badge, { tone: it.badgeTone }, it.badge));
          }));
      }),
      p.footer && h('div', { className: 'cp-side__foot' }, p.footer));
  }

  function TopBar(p) {
    return h('header', { className: cx('cp-topbar', p.variant === 'web' && 'cp-topbar--web', p.className) },
      h('div', { className: 'cp-topbar__lead' },
        p.onBack && h(IconButton, { icon: 'arrow-left', label: 'Back', onClick: p.onBack, variant: 'outline' }),
        h('div', { className: 'cp-topbar__text' }, p.eyebrow, h('h1', { className: 'cp-topbar__title' }, p.title), p.subtitle && h('p', { className: 'cp-topbar__sub' }, p.subtitle))),
      p.actions && h('div', { className: 'cp-topbar__actions' }, p.actions));
  }

  function Tabs(p) {
    var st = useState(p.defaultActive || 0), a = p.active != null ? p.active : st[0];
    return h('div', { className: cx('cp-tabs', p.className), role: 'tablist' }, (p.tabs || []).map(function (t, i) {
      var lab = typeof t === 'string' ? t : t.label;
      return h('button', { key: i, type: 'button', role: 'tab', 'aria-selected': i === a, className: cx('cp-tabs__btn', i === a && 'is-active'), onClick: function () { st[1](i); p.onChange && p.onChange(i); } }, lab, t.count != null && h(Badge, null, t.count));
    }));
  }

  function Breadcrumbs(p) {
    var it = p.items || [];
    return h('nav', { className: cx('cp-crumbs', p.className), 'aria-label': 'Breadcrumb' }, it.map(function (c, i) {
      var last = i === it.length - 1;
      return h(Fragment, { key: i }, last ? h('span', { 'aria-current': 'page' }, c.label) : h('a', { href: c.href || '#' }, c.label), !last && h(Icon, { name: 'chevron-right', size: 14 }));
    }));
  }

  function Toast(p) {
    var ic = { success: 'check-circle', error: 'alert', info: 'info' }[p.tone || 'info'];
    return h('div', { className: cx('cp-toast', p.animate && 'cp-toast--enter', p.className), role: p.tone === 'error' ? 'alert' : 'status' },
      h(Icon, { name: ic, size: 20 }), h('span', { className: 'cp-toast__msg' }, p.children), p.action && h('button', { type: 'button', className: 'cp-toast__action', onClick: p.onAction }, p.action));
  }

  function Banner(p) {
    var t = p.tone || 'info', ic = { info: 'info', success: 'check-circle', warning: 'alert', error: 'alert' }[t];
    return h('div', { className: cx('cp-banner', 'cp-banner--' + t, p.className), role: t === 'error' ? 'alert' : undefined },
      h(Icon, { name: ic, size: 20 }), h('div', { className: 'cp-banner__body' }, p.title && h('div', { className: 'cp-banner__title' }, p.title), p.children, p.action && h('div', { className: 'cp-banner__action' }, p.action)),
      p.onDismiss && h(IconButton, { icon: 'x', label: 'Dismiss', size: 'sm', onClick: p.onDismiss }));
  }

  function EmptyState(p) {
    return h('div', { className: cx('cp-empty', p.className) }, h(ModuleIcon, { name: p.module || 'academics', size: 96 }),
      h('h2', { className: 'cp-empty__title' }, p.title), p.body && h('p', { className: 'cp-empty__body' }, p.body), p.action);
  }

  function Sheet(p) {
    if (!p.open) return null;
    var dlg = p.variant === 'dialog';
    return h('div', { className: cx('cp-overlay', dlg && 'cp-overlay--dialog'), onClick: function (e) { if (e.target === e.currentTarget && p.onClose) p.onClose(); } },
      h('div', { className: cx('cp-sheet', dlg && 'cp-sheet--dialog', p.className), role: 'dialog', 'aria-modal': true, 'aria-label': p.title },
        !dlg && h('div', { className: 'cp-sheet__grab', 'aria-hidden': true }),
        h('div', { className: 'cp-sheet__head' }, h('h2', { className: 'cp-sheet__title' }, p.title), p.onClose && h(IconButton, { icon: 'x', label: 'Close', size: 'sm', variant: 'filled', onClick: p.onClose })),
        p.children, p.footer && h('div', { className: 'cp-sheet__foot' }, p.footer)));
  }

  function DataTable(p) {
    var cols = p.columns || [], rows = p.rows || [], key = p.rowKey || 'id', ps = p.pageSize || 8;
    var so = useState(p.defaultSort || null), sel = useState([]), pg = useState(0);
    var sorted = rows.slice();
    if (so[0]) { var k = so[0].key, d = so[0].dir === 'desc' ? -1 : 1; sorted.sort(function (a, b) { var x = a[k], y = b[k]; return (x > y ? 1 : x < y ? -1 : 0) * d; }); }
    var pages = Math.max(1, Math.ceil(sorted.length / ps)), page = Math.min(pg[0], pages - 1), view = sorted.slice(page * ps, page * ps + ps);
    var ids = sel[0], allOn = view.length > 0 && view.every(function (r) { return ids.indexOf(r[key]) >= 0; });
    function toggle(id) { sel[1](ids.indexOf(id) >= 0 ? ids.filter(function (x) { return x !== id; }) : ids.concat([id])); }
    function sortBy(c) { if (!c.sortable) return; so[1](so[0] && so[0].key === c.key && so[0].dir === 'asc' ? { key: c.key, dir: 'desc' } : { key: c.key, dir: 'asc' }); }
    return h('div', { className: cx('cp-table-wrap', p.className) },
      p.selectable && ids.length > 0 && h('div', { className: 'cp-table-bulk', role: 'status' }, h('span', { style: { flex: 1 } }, ids.length + ' selected'), (p.bulkActions || []).map(function (b, i) { return h(Button, { key: i, size: 'sm', variant: 'ghost', icon: b.icon, onClick: function () { b.onClick && b.onClick(ids); } }, b.label); }), h(Button, { size: 'sm', variant: 'ghost', onClick: function () { sel[1]([]); } }, 'Clear')),
      h('div', { className: 'cp-table-scroll' }, h('table', { className: 'cp-table' },
        h('thead', null, h('tr', null,
          p.selectable && h('th', { style: { width: 48 } }, h(Checkbox, { 'aria-label': 'Select all on this page', checked: allOn, onChange: function () { sel[1](allOn ? ids.filter(function (x) { return !view.some(function (r) { return r[key] === x; }); }) : ids.concat(view.map(function (r) { return r[key]; }).filter(function (x) { return ids.indexOf(x) < 0; }))); } })),
          cols.map(function (c) {
            var on = so[0] && so[0].key === c.key;
            return h('th', { key: c.key, className: c.align === 'right' ? 'is-num' : undefined, 'aria-sort': on ? (so[0].dir === 'asc' ? 'ascending' : 'descending') : undefined, style: { width: c.width } },
              c.sortable ? h('button', { type: 'button', onClick: function () { sortBy(c); } }, c.label, h(Icon, { name: on ? (so[0].dir === 'asc' ? 'chevron-up' : 'chevron-down') : 'sort', size: 14 })) : c.label);
          }))),
        h('tbody', null, view.length === 0 ? h('tr', null, h('td', { colSpan: cols.length + (p.selectable ? 1 : 0), style: { height: 120, textAlign: 'center', color: 'var(--text-secondary)' } }, p.empty || 'Nothing here yet.')) :
          view.map(function (r) {
            var on = ids.indexOf(r[key]) >= 0;
            return h('tr', { key: r[key], className: on ? 'is-selected' : undefined, onClick: p.onRowClick ? function () { p.onRowClick(r); } : undefined, style: p.onRowClick ? { cursor: 'pointer' } : undefined },
              p.selectable && h('td', { onClick: function (e) { e.stopPropagation(); } }, h(Checkbox, { 'aria-label': 'Select row', checked: on, onChange: function () { toggle(r[key]); } })),
              cols.map(function (c) { return h('td', { key: c.key, className: c.align === 'right' ? 'is-num' : undefined }, c.render ? c.render(r) : r[c.key]); }));
          })))),
      h('div', { className: 'cp-table-bar' }, h('span', { className: 'cp-num' }, sorted.length ? (page * ps + 1) + '–' + Math.min(sorted.length, page * ps + ps) + ' of ' + sorted.length : '0 results'),
        h('span', { style: { display: 'flex', gap: 4 } }, h(IconButton, { icon: 'chevron-left', label: 'Previous page', size: 'sm', disabled: page === 0, onClick: function () { pg[1](page - 1); } }), h(IconButton, { icon: 'chevron-right', label: 'Next page', size: 'sm', disabled: page >= pages - 1, onClick: function () { pg[1](page + 1); } }))));
  }

  function AttendanceRoll(p) {
    var students = p.students || [], init = {};
    students.forEach(function (s) { init[s.id] = (p.defaultValue || {})[s.id] || null; });
    var st = useState(init), val = p.value || st[0];
    function set(id, s) { var nx = Object.assign({}, val); nx[id] = nx[id] === s ? null : s; st[1](nx); p.onChange && p.onChange(nx); }
    function all() { var nx = {}; students.forEach(function (s) { nx[s.id] = val[s.id] || 'present'; }); st[1](nx); p.onChange && p.onChange(nx); }
    var n = { present: 0, absent: 0, late: 0, left: 0 }; students.forEach(function (s) { if (val[s.id]) n[val[s.id]]++; else n.left++; });
    var opts = [['present', 'P', 'Present'], ['absent', 'A', 'Absent'], ['late', 'L', 'Late']];
    return h(Card, { variant: 'flush', className: cx('cp-roll', p.className) },
      h('div', { className: 'cp-roll__head' }, h('div', { className: 'cp-roll__heading' }, h('div', { className: 'title3' }, p.title || 'Roll call'), h('div', { className: 'cp-roll__counts', 'aria-live': 'polite' }, [['var(--success)', n.present, 'present'], ['var(--error)', n.absent, 'absent'], ['var(--warning)', n.late, 'late'], n.left > 0 && ['var(--border-intense)', n.left, 'left']].filter(Boolean).map(function (c) { return h('span', { key: c[2], className: 'cp-roll__count' }, h('i', { 'aria-hidden': true, style: { background: c[0] } }), h('b', null, c[1]), ' ' + c[2]); }))),
        h(Button, { size: 'sm', variant: 'secondary', icon: 'check', onClick: all }, 'Mark rest present')),
      h('div', { role: 'list' }, students.map(function (s) {
        return h('div', { key: s.id, className: 'cp-roll__row', role: 'listitem' }, h(Avatar, { name: s.name, src: s.photo, size: 40 }),
          h('div', { className: 'cp-roll__name' }, h('div', { className: 'cp-lrow__title' }, s.name), h('div', { className: 'cp-lrow__sub cp-num' }, 'Roll ' + s.roll + (s.note ? ' · ' + s.note : ''))),
          h('div', { className: 'cp-roll__opts', role: 'group', 'aria-label': 'Attendance for ' + s.name }, opts.map(function (o) { return h('button', { key: o[0], type: 'button', className: 'cp-roll__opt', 'data-s': o[0], 'aria-pressed': val[s.id] === o[0], 'aria-label': o[2], title: o[2], onClick: function () { set(s.id, o[0]); } }, h('span', { className: 'cp-roll__short', 'aria-hidden': true }, o[1]), h('span', { className: 'cp-roll__long', 'aria-hidden': true }, o[2])); })));
      })));
  }

  function AttendanceCalendar(p) {
    var days = p.days || [], start = p.startDay || 0, dow = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    var label = { present: 'present', absent: 'absent', late: 'late', holiday: 'holiday', today: 'today' };
    return h('div', { className: p.className },
      p.title && h('div', { className: 'title3', style: { marginBottom: 12 } }, p.title),
      h('div', { className: 'cp-cal', role: 'grid', 'aria-label': p.title },
        dow.map(function (d, i) { return h('div', { key: 'd' + i, className: 'cp-cal__dow', 'aria-hidden': true }, d); }),
        Array.from({ length: start }).map(function (_, i) { return h('div', { key: 'e' + i }); }),
        days.map(function (s, i) { return h('div', { key: i, className: 'cp-cal__day', 'data-s': s || undefined, role: 'gridcell', 'aria-label': 'Day ' + (i + 1) + (s ? ', ' + label[s] : '') }, i + 1); })),
      h('div', { className: 'cp-cal__legend' }, [['present', 'var(--success)', 'Present'], ['late', 'var(--warning)', 'Late'], ['absent', 'var(--error)', 'Absent']].map(function (l) { return h('span', { key: l[0] }, h('i', { style: { background: l[1] } }), l[2]); })));
  }

  function TimetableDay(p) {
    return h('div', { className: cx('cp-tt', p.className) }, (p.periods || []).map(function (s, i) {
      var brk = s.type === 'break';
      return h('div', { key: i, className: 'cp-tt__slot' }, h('div', { className: 'cp-tt__time' }, s.time),
        h('div', { className: cx('cp-tt__card', s.state === 'now' && 'is-now', s.state === 'past' && 'is-past', brk && 'is-break') },
          !brk && h(ModuleIcon, { name: s.module || 'academics', size: 36, flat: true }),
          h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: 'cp-lrow__title' }, s.subject), !brk && h('div', { className: 'cp-lrow__sub' }, [s.teacher, s.room].filter(Boolean).join(' · '))),
          s.state === 'now' && h(StatusPill, { status: 'live' }),
          s.state === 'now' && s.progress != null && h('span', { className: 'cp-tt__now', style: { width: s.progress + '%' }, 'aria-hidden': true })));
    }));
  }

  function money(n, cur) { return (cur || '₹') + Number(n).toLocaleString('en-IN'); }
  function FeeCard(p) {
    var paid = p.status === 'paid';
    return h(Card, { className: p.className },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 } }, h(ModuleIcon, { name: 'fees', size: 44 }), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: 'title3' }, p.title), h('div', { className: 'body3 cp-muted' }, p.term)), h(StatusPill, { status: p.status || 'due' })),
      h('div', { className: 'cp-fee__amt' }, money(p.amount, p.currency)),
      h('div', { className: 'body3 cp-muted', style: { marginTop: 4 } }, paid ? 'Paid on ' + p.paidOn : 'Due by ' + p.due),
      p.items && h('div', { className: 'cp-fee__lines' }, p.items.map(function (it, i) { return h('div', { key: i, className: 'cp-fee__line' }, h('span', null, it.label), h('span', null, money(it.amount, p.currency))); })),
      paid ? h(Button, { variant: 'secondary', block: true, icon: 'download', onClick: p.onReceipt, style: p.items ? null : { marginTop: 16 } }, 'Download receipt')
        : h(Button, { block: true, size: 'lg', loading: p.status === 'pending', onClick: p.onPay, style: p.items ? null : { marginTop: 16 } }, 'Pay ' + money(p.amount, p.currency)));
  }

  function GradeCard(p) {
    return h(Card, { className: p.className },
      h('div', { style: { display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 } }, h('div', { style: { flex: 1 } }, h('div', { className: 'title2' }, p.exam), h('div', { className: 'body3 cp-muted' }, p.meta)), p.overall != null && h(ProgressRing, { value: p.overall, size: 64, tone: 'academics', label: 'Overall' })),
      (p.subjects || []).map(function (s, i) {
        var pct = Math.round(s.score / s.max * 100);
        return h('div', { key: i, className: 'cp-grade__row' }, h('div', { style: { minWidth: 0 } }, h('div', { className: 'cp-lrow__title', style: { fontSize: 14, fontWeight: 500 } }, s.name), h(ProgressBar, { value: pct, tone: pct < 40 ? 'error' : 'academics', className: 'cp-grade__bar' })),
          h('span', { className: 'cp-num body2' }, s.score, h('span', { className: 'cp-muted' }, '/' + s.max)), h('span', { className: 'cp-grade__letter' }, s.grade));
      }));
  }

  function HomeworkCard(p) {
    return h(Card, { onClick: p.onClick, className: p.className },
      h('div', { style: { display: 'flex', gap: 12, alignItems: 'flex-start' } }, h(ModuleIcon, { name: 'homework', size: 40, flat: true }),
        h('div', { style: { flex: 1, minWidth: 0 } }, h(Tag, { module: 'homework' }, p.subject), h('div', { className: 'title3', style: { margin: '8px 0 4px' } }, p.title), h('div', { className: 'body3 cp-muted' }, [p.teacher, 'Due ' + p.due].filter(Boolean).join(' · '))),
        h(StatusPill, { status: p.status || 'not-started' })),
      p.attachments > 0 && h('div', { className: 'body3 cp-muted', style: { display: 'flex', gap: 6, alignItems: 'center', marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border-subtle)' } }, h(Icon, { name: 'file', size: 16 }), p.attachments + (p.attachments === 1 ? ' attachment' : ' attachments')));
  }

  function NoticeCard(p) {
    return h(Card, { onClick: p.onClick, className: p.className },
      h('div', { style: { display: 'flex', gap: 12 } }, h(ModuleIcon, { name: p.module || 'notices', size: 40, flat: true }),
        h('div', { style: { flex: 1, minWidth: 0 } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } }, h('span', { className: 'body3 cp-muted', style: { flex: 1 } }, p.from + ' · ' + p.date), p.unread && h('span', { style: { width: 8, height: 8, borderRadius: '50%', background: 'var(--brand)' }, role: 'img', 'aria-label': 'Unread' })),
          h('div', { className: 'title3', style: { margin: '4px 0', fontWeight: p.unread ? 600 : 500 } }, p.title),
          p.excerpt && h('div', { className: 'body2 cp-muted', style: { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' } }, p.excerpt),
          (p.category || p.attachment || p.needsAck) && h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 } }, p.category && h(Tag, { module: p.module || 'notices' }, p.category), p.attachment && h(Tag, { module: 'exams', icon: 'file' }, p.attachment), p.needsAck && h(StatusPill, { status: 'waiting' }, 'Needs your signature')))));
  }

  function EventCard(p) {
    var m = p.module || 'events', tone = ModuleIcon.tone(m);
    return h(Card, { onClick: p.onClick, className: cx('cp-event', p.className) },
      h('div', { className: cx('cp-event__art', 'cp-event__art--' + tone) }, p.image ? h('img', { src: p.image, alt: '', style: { width: '100%', height: '100%', objectFit: 'cover' } }) : h(ModuleIcon, { name: m, size: 96 }),
        h('div', { className: 'cp-event__date' }, h('span', { className: 'cp-event__day' }, p.day), h('span', { className: 'cp-event__mon' }, p.month))),
      h('div', { className: 'cp-event__body' }, p.tag && h('span', { className: 'label2', style: { color: 'var(--brand-text)' } }, p.tag), h('div', { className: 'title3' }, p.title), h('div', { className: 'body3 cp-muted' }, [p.time, p.venue].filter(Boolean).join(' · '))));
  }

  function BusTracker(p) {
    var stops = p.stops || [], cur = stops.findIndex(function (s) { return s.state === 'current'; });
    var pts = [[24, 120], [80, 92], [150, 104], [210, 60], [280, 72], [340, 34]];
    var path = 'M' + pts.map(function (q) { return q.join(' '); }).join(' L');
    var bi = cur < 0 ? 0 : Math.min(pts.length - 1, Math.round(cur / Math.max(1, stops.length - 1) * (pts.length - 1)));
    var done = 'M' + pts.slice(0, bi + 1).map(function (q) { return q.join(' '); }).join(' L');
    return h(Card, { variant: 'flush', className: p.className },
      h('div', { className: 'cp-bus__map' },
        h('svg', { viewBox: '0 0 364 150', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true },
          h('path', { className: 'cp-bus__road', d: 'M0 40 H364 M0 110 H364 M60 0 V150 M190 0 V150 M300 0 V150', strokeWidth: 10, fill: 'none', opacity: .5 }),
          h('path', { d: path, stroke: 'var(--border-intense)', strokeWidth: 4, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', strokeDasharray: '1 7' }),
          h('path', { className: 'cp-bus__route', d: done, strokeWidth: 4, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' }),
          pts.map(function (q, i) { return h('circle', { key: i, cx: q[0], cy: q[1], r: 4, fill: 'var(--bg)', stroke: i <= bi ? 'var(--brand)' : 'var(--border-intense)', strokeWidth: 2 }); }),
          h('circle', { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 9, fill: 'var(--brand)' }),
          h('path', { d: 'M' + (pts[pts.length - 1][0] - 4) + ' ' + pts[pts.length - 1][1] + 'l3-3 3 3v3h-6z', fill: 'var(--on-brand)' })),
        h('div', { style: { position: 'absolute', left: 'calc(' + (pts[bi][0] / 364 * 100) + '% - 22px)', top: 'calc(' + (pts[bi][1] / 150 * 100) + '% - 38px)' } }, h(ModuleIcon, { name: 'transport', size: 44 })),
        p.live && h('span', { className: 'cp-bus__live' }, h('span', { className: 'cp-bus__pulse', 'aria-hidden': true }), 'Live')),
      h('div', { className: 'cp-bus__eta' }, h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: 'body3 cp-muted' }, p.bus + ' · ' + p.route), h('div', { className: 'title1', 'aria-live': 'polite' }, p.eta)), h(StatusPill, { status: p.status || 'on-route' })),
      h('ol', { className: 'cp-bus__stops' }, stops.map(function (s, i) {
        return h('li', { key: i, className: 'cp-bus__stop', 'data-s': s.state }, h('span', { className: 'cp-bus__node', 'aria-hidden': true }), h('span', null, h('span', { className: 'cp-bus__stopname' }, s.name), s.state === 'home' && h('span', { className: 'body3', style: { display: 'block', color: 'var(--brand-text)' } }, 'Your stop')), h('span', { className: 'cp-bus__time' }, s.time));
      })),
      p.driver && h('div', { className: 'cp-bus__driver' }, h(Avatar, { name: p.driver.name, size: 40 }), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: 'title3' }, p.driver.name), h('div', { className: 'body3 cp-muted' }, p.driver.role || 'Driver')), h(IconButton, { icon: 'message', label: 'Message ' + p.driver.name, variant: 'outline' }), h(IconButton, { icon: 'phone', label: 'Call ' + p.driver.name, variant: 'outline' })));
  }

  function BusRouteCard(p) {
    var pct = Math.round((p.boarded || 0) / Math.max(1, p.students || 1) * 100);
    return h(Card, { onClick: p.onClick, className: p.className },
      h('div', { style: { display: 'flex', gap: 12, alignItems: 'center' } }, h(ModuleIcon, { name: 'transport', size: 44 }), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: 'title3' }, p.bus + ' · ' + p.route), h('div', { className: 'body3 cp-muted' }, p.driver + ' · ' + p.plate)), h(StatusPill, { status: p.status || 'on-route' })),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, margin: '16px 0 12px' } },
        h('div', null, h('div', { className: 'body3 cp-muted' }, 'Next stop'), h('div', { className: 'label1' }, p.nextStop)),
        h('div', null, h('div', { className: 'body3 cp-muted' }, 'ETA'), h('div', { className: 'label1 cp-num' }, p.eta))),
      h(ProgressBar, { value: pct, tone: 'transport', label: 'Boarded', valueLabel: (p.boarded || 0) + ' of ' + p.students }));
  }

  function StudentCard(p) {
    return h(Card, { className: p.className },
      h('div', { style: { display: 'flex', gap: 16, alignItems: 'center' } }, h(Avatar, { name: p.name, src: p.photo, size: 64 }),
        h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: 'title2' }, p.name), h('div', { className: 'body2 cp-muted cp-num' }, p.grade + ' · Roll ' + p.roll), p.admission && h('div', { className: 'body3 cp-muted cp-num' }, 'Adm. no. ' + p.admission))),
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginTop: 16 } },
        [['Attendance', p.attendance + '%', 'attendance'], ['Avg. score', p.score + '%', 'academics'], ['Fees', p.fees, 'fees']].map(function (k) {
          return h('div', { key: k[0], className: 'cp-card cp-card--sunken', style: { padding: 12, borderRadius: 12 } }, h('div', { className: 'body3 cp-muted' }, k[0]), h('div', { className: 'title3 cp-num' }, k[1]));
        })),
      p.guardian && h('div', { className: 'cp-lrow', style: { padding: '12px 0 0', minHeight: 0, marginTop: 12, borderTop: '1px solid var(--border-subtle)' } }, h(Avatar, { name: p.guardian.name, size: 32 }), h('div', { className: 'cp-lrow__main' }, h('div', { className: 'cp-lrow__title', style: { fontSize: 14 } }, p.guardian.name), h('div', { className: 'cp-lrow__sub' }, p.guardian.relation + ' · ' + p.guardian.phone)), h(IconButton, { icon: 'phone', label: 'Call ' + p.guardian.name, variant: 'outline', size: 'sm' })));
  }

  function LeaveRequestCard(p) {
    var st = useState(p.status || 'waiting'), s = st[0];
    return h(Card, { className: p.className },
      h('div', { style: { display: 'flex', gap: 12, alignItems: 'center' } }, h(Avatar, { name: p.name, size: 40 }), h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: 'title3' }, p.name), h('div', { className: 'body3 cp-muted' }, p.role)), h(StatusPill, { status: s })),
      h('div', { className: 'cp-card cp-card--sunken', style: { margin: '12px 0', padding: 12, borderRadius: 12 } }, h('div', { className: 'label1 cp-num' }, p.from + ' – ' + p.to + ' · ' + p.days + (p.days === 1 ? ' day' : ' days')), h('div', { className: 'body2 cp-muted', style: { marginTop: 4 } }, p.reason)),
      s === 'waiting' ? h('div', { style: { display: 'flex', gap: 8 } }, h(Button, { variant: 'secondary', block: true, onClick: function () { st[1]('rejected'); p.onDecide && p.onDecide('rejected'); } }, 'Decline'), h(Button, { block: true, onClick: function () { st[1]('approved'); p.onDecide && p.onDecide('approved'); } }, 'Approve'))
        : h(Button, { variant: 'ghost', size: 'sm', onClick: function () { st[1]('waiting'); } }, 'Undo'));
  }

  function ChatBubble(p) {
    var me = p.from === 'me';
    return h(Fragment, null, h('div', { className: cx('cp-bubble', me ? 'cp-bubble--me' : 'cp-bubble--them', p.className) }, p.children),
      p.time && h('div', { className: cx('cp-bubble__meta', me && 'cp-bubble__meta--me') }, p.time, me && p.read ? ' · Seen' : ''));
  }

export {
    Button, IconButton, Chip, SegmentedControl, TextField, SearchField, Select,
    Checkbox, Radio, Switch, OtpInput, FileDrop, Icon, ModuleIcon, Avatar, AvatarStack,
    Badge, StatusPill, Tag, Card, ListRow, StatTile, ProgressBar, ProgressRing, Skeleton,
    TabBar, Sidebar, TopBar, Tabs, Breadcrumbs, Toast, Banner, EmptyState, Sheet, DataTable,
    AttendanceRoll, AttendanceCalendar, TimetableDay, FeeCard, GradeCard, HomeworkCard,
    NoticeCard, EventCard, BusTracker, BusRouteCard, StudentCard, LeaveRequestCard, ChatBubble
};
