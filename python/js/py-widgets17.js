// Python playground (stage 6 — email): switch on HTML, an attachment, Cc and more recipients,
// and see the EmailMessage code and the MIME structure Python builds. Checked against real Python.
(function (SD) {
  'use strict';
  const { h, kit } = SD;
  const W = SD.pyWidgets;
  SD.pyMailOptions = { html: [false, true], attach: [false, true], cc: [false, true], many: [false, true] };
  const TO = (o) => (o.many ? 'asha@example.com, ravi@example.com' : 'asha@example.com');

  SD.pyMailCode = (o) => `from email.message import EmailMessage

msg = EmailMessage()
msg["From"] = "reports@example.com"
msg["To"] = "${TO(o)}"${o.cc ? '\nmsg["Cc"] = "manager@example.com"' : ''}
msg["Subject"] = "Weekly sales"
msg.set_content("Revenue this week: 181.50")${o.html ? '\nmsg.add_alternative("<p>Revenue this week: <b>181.50</b></p>", subtype="html")' : ''}${o.attach ? '\nmsg.add_attachment(b"Region,Revenue\\nNorth,90.0\\n", maintype="text", subtype="csv", filename="sales.csv")' : ''}

print("To:", msg["To"])
print("Cc:", msg["Cc"])
print("Type:", msg.get_content_type())
for part in msg.walk():
    line = "  - " + part.get_content_type()
    if part.get_filename():
        line += " (" + part.get_filename() + ")"
    print(line)`;

  SD.pyMailParts = (o) => {
    const body = o.html ? ['multipart/alternative', 'text/plain', 'text/html'] : ['text/plain'];
    return o.attach ? ['multipart/mixed', ...body, 'text/csv (sales.csv)'] : body;
  };
  SD.pyMailExpect = (o) => [`To: ${TO(o)}`, `Cc: ${o.cc ? 'manager@example.com' : 'None'}`, `Type: ${SD.pyMailParts(o)[0]}`, ...SD.pyMailParts(o).map((p) => '  - ' + p)].join('\n');

  SD.pyMailNote = (o) => {
    const n = [];
    if (o.attach && o.html) n.push('📦 <b>multipart/mixed</b> holds two things: the message body (itself a <b>multipart/alternative</b> with a plain and an HTML version) and the CSV file.');
    else if (o.attach) n.push('📎 Adding an attachment turns the message into <b>multipart/mixed</b>: the text part plus the file part.');
    else if (o.html) n.push('🎨 <b>multipart/alternative</b> = the same message twice: plain text for simple mail apps, HTML for the rest. The mail app shows the <b>last</b> one it can display.');
    else n.push('✉️ The simplest email: one <b>text/plain</b> part. Python wrote all the MIME details for you.');
    if (!o.cc) n.push('A header you never set gives <code>None</code>, like <code>dict.get</code>.');
    if (o.many) n.push('Several people go in <b>one</b> header, separated by commas. For hidden copies use <code>msg["Bcc"]</code> — <code>send_message</code> sends to them but removes the header.');
    return n.join(' ');
  };

  W.mailbuild = (root) => {
    const o = { html: true, attach: true, cc: false, many: false };
    const tree = h('div', { class: 'py-mail-tree' }), box = h('div'), note = h('div', { class: 'w-note' });
    function draw() {
      tree.innerHTML = '';
      // how deep each part sits: the CSV is a child of "mixed", next to the body — not inside "alternative"
      const top = o.attach ? 1 : 0;
      const depths = [...(o.attach ? [0] : []), ...(o.html ? [top, top + 1, top + 1] : [top]), ...(o.attach ? [1] : [])];
      SD.pyMailParts(o).forEach((p, i) => {
        tree.append(h('div', { class: 'py-mail-part' + (p.startsWith('multipart') ? ' multi' : ''), style: { marginLeft: depths[i] * 22 + 'px' } },
          { 'multipart/mixed': '📦 ', 'multipart/alternative': '🔀 ', 'text/plain': '📝 ', 'text/html': '🎨 ' }[p] || '📎 ', h('code', null, p)));
      });
      box.innerHTML = '';
      box.append(SD.pyCode(SD.pyMailCode(o), 'py', SD.pyMailExpect(o)));
      note.innerHTML = SD.pyMailNote(o);
    }
    const t = (label, k) => kit.toggle(label, (v) => { o[k] = v; draw(); }, o[k]);
    root.append(h('div', { class: 'py-w-row' }, t('HTML version', 'html'), t('attach sales.csv', 'attach'), t('Cc manager', 'cc'), t('2 recipients', 'many')),
      h('div', { class: 'mini-title' }, 'What Python builds'), tree, box, note);
    draw();
  };
})(window.SD);
