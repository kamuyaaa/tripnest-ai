const fs = require('fs');
const path = require('path');

const out = path.join(__dirname, 'final_images');
fs.mkdirSync(out, { recursive: true });

function esc(value) { return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function base(title, width = 1400, height = 900) {
  return [`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e2e2" stroke-width="1"/></pattern><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#111"/></marker></defs>`,
    `<rect width="100%" height="100%" fill="white"/><rect width="100%" height="100%" fill="url(#grid)"/><text x="${width / 2}" y="42" text-anchor="middle" class="title">${esc(title)}</text>`,
    `<style>text{font-family:'Times New Roman',Times,serif;fill:#111}.title{font-size:26px;font-weight:bold}.label{font-size:18px}.small{font-size:15px}.tiny{font-size:13px}.box{fill:white;stroke:#111;stroke-width:2}.round{fill:white;stroke:#111;stroke-width:2}.line{stroke:#111;stroke-width:2;fill:none;marker-end:url(#arrow)}.dash{stroke:#111;stroke-width:2;fill:none;stroke-dasharray:7 5;marker-end:url(#arrow)}.plain{stroke:#111;stroke-width:2;fill:none}.store{fill:white;stroke:#111;stroke-width:2}</style>`];
}
function end(parts) { parts.push('</svg>'); return parts.join('\n'); }
function box(p, x, y, w, h, lines, rounded = false) { p.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rounded ? 16 : 0}" class="${rounded ? 'round' : 'box'}"/>`); multiline(p, x + w / 2, y + h / 2, lines, 'label'); }
function multiline(p, x, y, lines, cls = 'label', gap = 20) { const offset = (lines.length - 1) * gap / 2; lines.forEach((line, i) => p.push(`<text x="${x}" y="${y - offset + i * gap + 6}" text-anchor="middle" class="${cls}">${esc(line)}</text>`)); }
function ellipse(p, x, y, w, h, lines) { p.push(`<ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}" class="box"/>`); multiline(p, x + w / 2, y + h / 2, lines, 'label'); }
function arrow(p, x1, y1, x2, y2, label = '', dashed = false) { p.push(`<path d="M ${x1} ${y1} L ${x2} ${y2}" class="${dashed ? 'dash' : 'line'}"/>`); if (label) p.push(`<text x="${(x1+x2)/2}" y="${(y1+y2)/2 - 8}" text-anchor="middle" class="small">${esc(label)}</text>`); }
function pathArrow(p, d, label = '', x = 0, y = 0, dashed = false) { p.push(`<path d="${d}" class="${dashed ? 'dash' : 'line'}"/>`); if (label) p.push(`<text x="${x}" y="${y}" text-anchor="middle" class="small">${esc(label)}</text>`); }
function actor(p, x, y, label) { p.push(`<circle cx="${x}" cy="${y}" r="12" class="box"/><path d="M ${x} ${y+12} L ${x} ${y+52} M ${x-22} ${y+28} L ${x+22} ${y+28} M ${x} ${y+52} L ${x-20} ${y+78} M ${x} ${y+52} L ${x+20} ${y+78}" class="plain"/>`); multiline(p, x, y + 102, label.split('\n'), 'small', 16); }
function store(p, x, y, w, label, id) { p.push(`<path d="M ${x} ${y} L ${x+w} ${y} M ${x} ${y+52} L ${x+w} ${y+52} M ${x+48} ${y} L ${x+48} ${y+52}" class="store"/>`); p.push(`<text x="${x+24}" y="${y+33}" text-anchor="middle" class="label">${esc(id)}</text><text x="${x+58}" y="${y+33}" class="label">${esc(label)}</text>`); }
function legend(p, y, items) { p.push(`<rect x="40" y="${y}" width="1320" height="56" fill="white" stroke="#111" stroke-width="1"/>`); p.push(`<text x="62" y="${y+34}" class="small" font-weight="bold">Legend:</text>`); let x = 145; items.forEach((item, i) => { const dash = item.dash ? 'stroke-dasharray="7 5"' : ''; const mark = item.arrow === false ? '' : 'marker-end="url(#arrow)"'; p.push(`<line x1="${x}" y1="${y+28}" x2="${x+43}" y2="${y+28}" stroke="#111" stroke-width="2" ${dash} ${mark}/><text x="${x+52}" y="${y+34}" class="tiny">${esc(item.text)}</text>`); x += 52 + item.text.length * 7.2 + 32; }); }

function useCase() {
  const p = base('TRIPNEST AI - USE CASE DIAGRAM', 1400, 980);
  p.push('<rect x="185" y="85" width="1030" height="770" fill="white" stroke="#111" stroke-width="2"/><text x="700" y="114" text-anchor="middle" class="label" font-weight="bold">TRIPNEST AI SYSTEM</text>');
  actor(p, 80, 225, 'Trip Creator'); actor(p, 80, 580, 'Trip Member'); actor(p, 1310, 270, 'Administrator');
  ellipse(p, 330, 145, 180, 64, ['Register / Login']); ellipse(p, 570, 145, 180, 64, ['Manage Profile']); ellipse(p, 330, 270, 180, 64, ['Create Trip']); ellipse(p, 570, 270, 180, 64, ['Generate Invite Link', '/ QR Code']); ellipse(p, 810, 270, 180, 64, ['Submit Preferences']); ellipse(p, 570, 395, 180, 64, ['Generate Itinerary']); ellipse(p, 810, 395, 180, 64, ['Vote on Itinerary']); ellipse(p, 330, 520, 180, 64, ['Record Expense']); ellipse(p, 570, 520, 180, 64, ['Settle Debt']); ellipse(p, 810, 520, 180, 64, ['Notify Trip Members']); ellipse(p, 570, 660, 180, 64, ['Submit Report']); ellipse(p, 810, 660, 180, 64, ['Review / Close Report']);
  arrow(p, 103, 250, 330, 178); arrow(p, 103, 250, 330, 302); arrow(p, 103, 250, 570, 177); arrow(p, 103, 605, 810, 302); arrow(p, 103, 605, 810, 427); arrow(p, 103, 605, 330, 552); arrow(p, 103, 605, 570, 552); arrow(p, 103, 605, 570, 692); arrow(p, 1286, 295, 990, 692);
  arrow(p, 510, 302, 570, 302, '<<include>>', true); arrow(p, 990, 302, 660, 395, '<<include>>', true); arrow(p, 750, 427, 810, 427, '<<include>>', true); arrow(p, 510, 552, 570, 552, '<<include>>', true); arrow(p, 750, 552, 810, 552, '<<include>>', true); arrow(p, 750, 427, 810, 552, '<<include>>', true);
  legend(p, 890, [{text:'solid line = actor association'}, {text:'dashed arrow = <<include>> support behaviour', dash:true}, {text:'AI and notifications are internal support behaviour, not entities'}]); return end(p);
}

function dfd0() {
  const p = base('DATA FLOW DIAGRAM - LEVEL 0', 1400, 850);
  box(p, 80, 250, 170, 80, ['User (Traveller)']); box(p, 80, 505, 170, 80, ['System Administrator']); box(p, 560, 315, 250, 110, ['TRIPNEST AI', 'SYSTEM'], true); store(p, 1030, 345, 270, 'TripNest Data', 'D1');
  arrow(p, 250, 278, 560, 340, 'Account, trip, preference, expense and report requests'); arrow(p, 560, 398, 250, 305, 'Itineraries, dashboards, reports and in-app notifications'); arrow(p, 250, 540, 560, 400, 'Administration and report-review requests'); arrow(p, 560, 430, 250, 565, 'Reports, account actions and confirmations'); arrow(p, 810, 370, 1030, 370, 'Store activity records'); arrow(p, 1030, 400, 810, 400, 'Stored system data');
  legend(p, 760, [{text:'rectangle = external entity'}, {text:'rounded rectangle = process'}, {text:'open-ended store = data store'}, {text:'arrow = data flow'}]); return end(p);
}

function dfd1() {
  const p = base('DATA FLOW DIAGRAM - LEVEL 1', 1400, 920);
  box(p, 55, 360, 140, 75, ['User']); box(p, 365, 115, 210, 75, ['1.0', 'Manage Users'], true); box(p, 365, 275, 210, 75, ['2.0', 'Manage Trips'], true); box(p, 365, 435, 210, 75, ['3.0', 'Manage Expenses'], true); box(p, 365, 595, 210, 75, ['4.0', 'Itinerary &', 'Recommendations'], true); store(p, 780, 125, 170, 'Users', 'D1'); store(p, 780, 285, 170, 'Trips', 'D2'); store(p, 780, 445, 190, 'Expenses', 'D3'); box(p, 1070, 585, 180, 75, ['Generated', 'Itinerary'], true);
  arrow(p, 195, 390, 365, 152, 'User data'); arrow(p, 195, 390, 365, 312, 'Trip data'); arrow(p, 195, 390, 365, 472, 'Expense data'); arrow(p, 195, 390, 365, 632, 'Recommendation request'); arrow(p, 575, 152, 780, 152, 'User records'); arrow(p, 575, 312, 780, 312, 'Trip records'); arrow(p, 575, 472, 780, 472, 'Expense records'); arrow(p, 575, 632, 1070, 622, 'Generate from trip context'); arrow(p, 1070, 650, 575, 650, 'Itinerary suggestions');
  legend(p, 810, [{text:'rectangle = external user/output'}, {text:'rounded rectangle = process'}, {text:'open-ended store = data store'}, {text:'AI is internal support behaviour, not an entity'}]); return end(p);
}

function dfdTrip() {
  const p = base('DATA FLOW DIAGRAM - LEVEL 2: TRIP MANAGEMENT', 1400, 1000);
  box(p, 555, 70, 250, 64, ['User (Trip Owner)']); box(p, 555, 185, 250, 78, ['2.1', 'Create Trip'], true); box(p, 555, 310, 250, 78, ['2.2', 'Validate Trip Details'], true); box(p, 555, 435, 250, 78, ['2.3', 'Store Trip'], true); box(p, 555, 560, 250, 78, ['2.4', 'Invite Members'], true); box(p, 555, 685, 250, 78, ['2.5', 'Manage Trip Members'], true); box(p, 555, 810, 250, 78, ['2.6', 'Update Trip Details'], true); box(p, 100, 585, 220, 65, ['User (Trip Member)']); store(p, 1030, 550, 250, 'Trip Store', 'D2');
  arrow(p, 680, 134, 680, 185, 'Trip details'); arrow(p, 680, 263, 680, 310, 'Trip information'); arrow(p, 680, 388, 680, 435, 'Validated trip'); arrow(p, 680, 513, 680, 560, 'Stored trip'); arrow(p, 680, 638, 680, 685, 'Member information'); arrow(p, 680, 763, 680, 810, 'Updated trip details'); arrow(p, 805, 474, 1030, 574, 'Store trip'); arrow(p, 1030, 610, 805, 600, 'Trip details'); arrow(p, 320, 617, 555, 724, 'Join request / member details'); arrow(p, 805, 724, 1030, 640, 'Updated members'); arrow(p, 805, 849, 1030, 675, 'Updated trip'); arrow(p, 555, 600, 320, 618, 'Invite link / QR code');
  legend(p, 925, [{text:'external users initiate or receive trip actions'}, {text:'invite delivery is a supporting <<include>> behaviour'}, {text:'D2 stores trip and member data'}]); return end(p);
}

function dfdPreferences() {
  const p = base('DATA FLOW DIAGRAM - LEVEL 2: PREFERENCES & RECOMMENDATIONS', 1400, 970);
  box(p, 560, 70, 250, 64, ['User (Trip Member)']); box(p, 560, 190, 250, 78, ['3.1', 'Update Preferences'], true); box(p, 560, 320, 250, 78, ['3.2', 'Validate Preferences'], true); box(p, 560, 450, 250, 78, ['3.3', 'Store Preferences'], true); box(p, 560, 580, 250, 78, ['3.4', 'Build Recommendations'], true); box(p, 560, 710, 250, 78, ['3.5', 'View Recommendations'], true); store(p, 1010, 465, 280, 'Preference Store', 'D1'); box(p, 100, 735, 220, 64, ['User (Trip Member)']);
  arrow(p, 685, 134, 685, 190, 'Preferences'); arrow(p, 685, 268, 685, 320, 'Preference data'); arrow(p, 685, 398, 685, 450, 'Validated preferences'); arrow(p, 685, 528, 685, 580, 'Stored preferences'); arrow(p, 685, 658, 685, 710, 'Recommendation set'); arrow(p, 810, 488, 1010, 490, 'Store preferences'); arrow(p, 1010, 520, 810, 360, 'Existing preferences'); arrow(p, 685, 788, 210, 735, 'Displayed recommendations');
  legend(p, 870, [{text:'recommendations are generated from saved preferences and trip data'}, {text:'notifications are support behaviour, not an entity'}]); return end(p);
}

function dfdExpenses() {
  const p = base('DATA FLOW DIAGRAM - LEVEL 2: EXPENSE & SETTLEMENT MANAGEMENT', 1400, 990);
  box(p, 560, 70, 250, 64, ['User (Trip Member)']); box(p, 560, 175, 250, 72, ['3.1', 'Add Expense'], true); box(p, 560, 295, 250, 72, ['3.2', 'Validate Expense'], true); box(p, 560, 415, 250, 72, ['3.3', 'Store Expense'], true); box(p, 560, 535, 250, 72, ['3.4', 'Split & Simplify Debt'], true); box(p, 560, 655, 250, 72, ['3.5', 'Request Settlement'], true); box(p, 560, 775, 250, 72, ['3.6', 'Confirm / Decline Settlement'], true); store(p, 1010, 455, 280, 'Expense & Settlement Store', 'D3'); box(p, 100, 680, 230, 64, ['Creditor (Trip Member)']);
  arrow(p, 685, 134, 685, 175, 'Expense details'); arrow(p, 685, 247, 685, 295, 'Expense information'); arrow(p, 685, 367, 685, 415, 'Validated expense'); arrow(p, 685, 487, 685, 535, 'Stored expense'); arrow(p, 685, 607, 685, 655, 'Simplified balances'); arrow(p, 685, 727, 685, 775, 'Settlement request'); arrow(p, 810, 451, 1010, 480, 'Store expense'); arrow(p, 810, 571, 1010, 535, 'Updated balances'); arrow(p, 810, 690, 1010, 590, 'Pending settlement'); arrow(p, 330, 712, 560, 810, 'Accept / decline decision'); arrow(p, 810, 810, 1010, 645, 'Settlement status');
  legend(p, 885, [{text:'settlement request is an in-app support workflow'}, {text:'creditor confirmation updates D3'}, {text:'no notification service is modelled as an entity'}]); return end(p);
}

function dfdItinerary() {
  const p = base('DATA FLOW DIAGRAM - LEVEL 2: ITINERARY GENERATION & APPROVAL', 1400, 1000);
  box(p, 90, 70, 230, 64, ['Trip Members']); box(p, 360, 185, 230, 72, ['4.1', 'Collect Preferences'], true); box(p, 360, 315, 230, 72, ['4.2', 'Aggregate Preferences'], true); box(p, 360, 445, 230, 72, ['4.3', 'Generate Itinerary'], true); box(p, 360, 575, 230, 72, ['4.4', 'Store Itinerary'], true); box(p, 790, 185, 230, 72, ['4.5', 'Notify Members'], true); box(p, 790, 315, 230, 72, ['4.6', 'Record Votes'], true); box(p, 790, 445, 230, 72, ['4.7', 'Tally Votes'], true); box(p, 790, 575, 230, 72, ['4.8', 'Finalize Itinerary'], true); store(p, 1040, 610, 280, 'Itinerary Store', 'D2'); box(p, 650, 455, 150, 64, ['AI-supported', 'generation'], true);
  arrow(p, 205, 134, 360, 220, 'Preferences'); arrow(p, 475, 257, 475, 315, 'Saved preferences'); arrow(p, 475, 387, 475, 445, 'Aggregated preferences'); arrow(p, 590, 480, 650, 487, 'Generate'); arrow(p, 650, 510, 590, 610, 'Generated itinerary'); arrow(p, 475, 517, 475, 575, 'Itinerary data'); arrow(p, 590, 610, 1040, 640, 'Store itinerary'); arrow(p, 1040, 670, 790, 220, 'Itinerary details'); arrow(p, 905, 257, 905, 315, 'Vote submission'); arrow(p, 905, 387, 905, 445, 'Votes'); arrow(p, 905, 517, 905, 575, 'Vote outcome'); arrow(p, 1020, 610, 1040, 700, 'Approval status'); arrow(p, 790, 220, 205, 134, 'In-app itinerary-ready notification');
  legend(p, 890, [{text:'AI-supported generation is an internal support process'}, {text:'Notify Members is an internal <<include>> behaviour'}, {text:'no AI or notification entity is modelled'}]); return end(p);
}

function erd() {
  const p = base('TRIPNEST AI - ENTITY RELATIONSHIP DIAGRAM', 1500, 980);
  const entity = (x,y,w,title,fields) => { box(p,x,y,w,42,[title]); p.push(`<line x1="${x}" y1="${y+42}" x2="${x+w}" y2="${y+42}" class="plain"/>`); fields.forEach((field,i)=>p.push(`<text x="${x+12}" y="${y+64+i*22}" class="small">${esc(field)}</text>`)); p.push(`<rect x="${x}" y="${y}" width="${w}" height="${70+fields.length*22}" fill="none" stroke="#111" stroke-width="2"/>`); };
  entity(45,110,220,'User',['PK userId','fullName','email','profilePreferences']); entity(350,110,220,'Trip',['PK tripId','FK creatorId','destination','dates, budget, status']); entity(655,110,220,'TripMember',['PK memberId','FK tripId','FK userId','role, joinedAt']); entity(980,110,220,'Preference',['PK preferenceId','FK memberId','interests, travelStyle']); entity(1240,110,220,'Itinerary',['PK itineraryId','FK tripId','generatedContent','approvalStatus']); entity(110,545,220,'Expense',['PK expenseId','FK tripId','FK paidByUserId','amount, category']); entity(425,545,220,'ExpenseSplit',['PK splitId','FK expenseId','FK userId','amountOwed, isPaid']); entity(740,545,220,'DebtSettlement',['PK settlementId','FK tripId','FK fromUserId / toUserId','amount, status']); entity(1080,545,220,'Report',['PK reportId','FK submittedByUserId','reportType, status']);
  arrow(p,265,170,350,170,'creates 1..N'); arrow(p,570,170,655,170,'has 1..N'); arrow(p,875,170,980,170,'submits 1..N'); arrow(p,875,210,1240,170,'votes / approves'); arrow(p,460,250,220,545,'records 1..N'); arrow(p,220,700,425,700,'split 1..N'); arrow(p,330,740,740,740,'owes / settles'); arrow(p,220,250,1080,610,'submits 1..N');
  legend(p, 890, [{text:'rectangle = persistent domain entity'}, {text:'PK = primary key; FK = foreign key'}, {text:'email/notification delivery is support infrastructure, not an entity'}]); return end(p);
}

function architecture() {
  const p = base('TRIPNEST AI - SYSTEM ARCHITECTURE DIAGRAM', 1400, 940);
  p.push('<rect x="80" y="90" width="1240" height="120" fill="white" stroke="#111" stroke-width="2"/><text x="100" y="155" class="label">Presentation Layer</text>'); box(p, 365, 115, 185, 62, ['Web Browser', '(Desktop)'], true); box(p, 625, 115, 185, 62, ['Web Browser', '(Mobile)'], true); box(p, 885, 115, 185, 62, ['Administrator', 'Browser'], true);
  p.push('<rect x="80" y="250" width="1240" height="245" fill="white" stroke="#111" stroke-width="2"/><text x="100" y="380" class="label">Application Layer</text>'); box(p, 370, 285, 300, 170, ['Web/API Server','REST API gateway','Authentication','Business logic','AI orchestration'], true); box(p, 825, 315, 280, 115, ['Notification Support','in-app alerts + email API','(included system behaviour)'], true);
  p.push('<rect x="80" y="535" width="1240" height="130" fill="white" stroke="#111" stroke-width="2"/><text x="100" y="610" class="label">Data Layer</text>'); box(p, 390, 565, 270, 72, ['MongoDB Database','Users, Trips, Expenses, Reports'], true); box(p, 850, 565, 230, 72, ['File / Media Store','Profile photos, QR images'], true);
  p.push('<rect x="80" y="705" width="1240" height="110" fill="white" stroke="#111" stroke-width="2"/><text x="100" y="770" class="label">Support Integrations</text>'); box(p, 570, 728, 260, 64, ['AI and Email APIs', '(technical support only)'], true);
  arrow(p,458,177,520,285); arrow(p,718,177,530,285); arrow(p,977,177,970,315); arrow(p,520,455,520,565); arrow(p,605,455,605,728); arrow(p,965,430,965,565); arrow(p,965,430,700,728);
  legend(p, 850, [{text:'layered boxes = internal application layers'}, {text:'AI/email APIs = technical support integrations'}, {text:'not domain entities or user roles'}]); return end(p);
}

const diagrams = { use_case_diagram: useCase(), data_flow_level_0: dfd0(), data_flow_level_1: dfd1(), data_flow_level_2_trip_management: dfdTrip(), data_flow_level_2_preferences: dfdPreferences(), data_flow_level_2_expenses: dfdExpenses(), data_flow_level_2_itinerary: dfdItinerary(), entity_relationship_diagram: erd(), system_architecture_diagram: architecture() };
for (const [name, svg] of Object.entries(diagrams)) fs.writeFileSync(path.join(out, `${name}.svg`), svg);
console.log(`Created ${Object.keys(diagrams).length} SVG diagram files in ${out}`);
