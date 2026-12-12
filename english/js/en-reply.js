// 💬 Reply practice (#/reply): a real message arrives (manager, client, teammate). You see what it means and
// what you want to answer in Hindi, write the reply in English, and get: checker mistakes (Hindi + lesson),
// the useful phrases you used, and a model reply to compare, hear and save.
// Item: { id, e, from, msg, hiMsg (what the message says), plan (what you want to answer, Hindi), model, keys: [], rp?: role-play id }.
// Saved replies: SD.store 'en-reply' = { id: { text, at } }. Append new items (ids are the keys).
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;
  en.REPLIES = [
    { id: 'mig-update', e: '📊', kind: 'update', from: 'Anil (your manager)', msg: 'Hi, can you give me a quick update on the database migration? The client is asking.',
      hiMsg: 'डेटाबेस माइग्रेशन का छोटा-सा अपडेट दो, क्लाइंट पूछ रहा है।', plan: 'लगभग 80% हो गया है, आज शाम तक पूरा हो जाएगा। दो रिपोर्ट में छोटी दिक्कत है, उसे ठीक कर रहे हैं। पूरा होने पर बता दूँगा।',
      model: 'Hi Anil, sure. The migration is about 80% done, and we expect to finish it by this evening. We found a small issue with two reports, and we’re fixing it now. I’ll send you a final update once it’s complete.',
      keys: ['about 80% done', 'we expect to', 'by this evening', 'once it’s complete'] },
    { id: 'slow-dash', e: '🐢', kind: 'sorry', from: 'Maria (client)', msg: 'The dashboard has been very slow since this morning. Is something wrong?',
      hiMsg: 'सुबह से डैशबोर्ड बहुत धीमा है। कुछ गड़बड़ है क्या?', plan: 'बताने के लिए धन्यवाद, असुविधा के लिए माफ़ी। हमें पता है, टीम अभी जाँच कर रही है। एक घंटे के अंदर अपडेट दूँगा।',
      model: 'Hi Maria, thanks for letting us know, and sorry for the trouble. We’re aware of the issue, and our team is looking into it right now. I’ll update you within the hour.',
      keys: ['thanks for letting us know', 'sorry for the trouble', 'looking into it', 'within the hour'] },
    { id: 'pr-review', e: '👀', kind: 'ask', from: 'Kiran (teammate)', msg: 'Can you review my PR today? It’s blocking the release.',
      hiMsg: 'आज मेरा PR रिव्यू कर दोगे? उसकी वजह से रिलीज़ रुकी है।', plan: 'हाँ, लंच के बाद देख लूँगा। कुछ ज़रूरी हो तो बता देना, वह हिस्सा पहले देखूँगा।',
      model: 'Sure, I’ll review it after lunch. If anything is urgent, just ping me and I’ll look at that part first.',
      keys: ['I’ll review it', 'after lunch', 'ping me', 'first'] },
    { id: 'call-4pm', e: '📞', kind: 'no', from: 'Anil (your manager)', msg: 'Can you join the client call at 4 pm today?',
      hiMsg: 'आज 4 बजे क्लाइंट कॉल में आ सकते हो?', plan: 'माफ़ी, 4 बजे दूसरी मीटिंग है। क्या 5 बजे कर सकते हैं? नहीं तो रवि प्रोजेक्ट अच्छे से जानता है, वह आ सकता है।',
      model: 'Sorry, I have another meeting at 4 pm. Could we move the call to 5? If not, Ravi knows the project well and could join instead.',
      keys: ['another meeting', 'Could we move', 'If not', 'instead'] },
    { id: 'runbook', e: '📘', kind: 'ask', from: 'Tom (new colleague)', msg: 'Where can I find the runbook for the backup job?',
      hiMsg: 'बैकअप जॉब की रनबुक कहाँ मिलेगी?', plan: 'Confluence में Operations > Runbooks के अंदर है। कुछ समझ न आए तो बताना।',
      model: 'It’s on Confluence, under Operations > Runbooks. Let me know if anything is unclear, and I’m happy to walk you through it.',
      keys: ['It’s on', 'under', 'Let me know', 'happy to'] },
    { id: 'deploy-fail', e: '💥', kind: 'update', from: 'Anil (your manager)', msg: 'Why did the deployment fail last night?',
      hiMsg: 'कल रात डिप्लॉयमेंट क्यों फ़ेल हुआ?', plan: 'नए रिलीज़ में एक config value ग़लत थी, इसलिए health checks फ़ेल हुए। 10 मिनट में rollback किया, तब से सब ठीक है। आगे के लिए pipeline में config check जोड़ रहे हैं।',
      model: 'A config value was wrong in the new release, so the health checks failed. We rolled back within ten minutes, and everything has been stable since then. To prevent this, we’re adding a config check to the pipeline.',
      keys: ['so', 'rolled back', 'since then', 'To prevent this'] },
    { id: 'leave-friday', e: '🌴', kind: 'no', from: 'Sara (release manager)', msg: 'Are you available next Friday for the release?',
      hiMsg: 'अगले शुक्रवार रिलीज़ के लिए उपलब्ध हो?', plan: 'अफ़सोस, अगले शुक्रवार छुट्टी पर हूँ। प्रिया मेरी जगह संभालेगी, गुरुवार को उसे सब सौंप दूँगा।',
      model: 'Unfortunately, I’m on leave next Friday. Priya will cover for me, and I’ll hand everything over to her on Thursday.',
      keys: ['Unfortunately', 'on leave', 'cover for me', 'hand everything over'] },
    { id: 'feature-monday', rp: 'rp-deadline', e: '📅', kind: 'no', from: 'Maria (client)', msg: 'Can you add this new feature by Monday?',
      hiMsg: 'क्या यह नया फ़ीचर सोमवार तक जोड़ सकते हो?', plan: 'सोमवार मुश्किल है, क्योंकि टेस्टिंग के लिए भी समय चाहिए। बुधवार तक दे सकते हैं, या सोमवार तक छोटा पहला वर्ज़न। आपके लिए क्या ठीक रहेगा?',
      model: 'Thanks for the request. Monday will be difficult, because we also need time to test it properly. We could deliver it by Wednesday, or a smaller first version by Monday. Which works better for you?',
      keys: ['will be difficult', 'because', 'We could', 'Which works better'] },
    { id: 'staging-down', e: '🔥', kind: 'update', from: 'Kiran (teammate)', msg: 'The staging server is down again 😩',
      hiMsg: 'स्टेजिंग सर्वर फिर से डाउन है।', plan: 'बताने के लिए धन्यवाद। मैं अभी देख रहा हूँ, 10 मिनट में बताता हूँ।',
      model: 'Thanks for flagging it. I’m checking it now and will get back to you in ten minutes.',
      keys: ['Thanks for flagging', 'I’m checking', 'get back to you', 'in ten minutes'] },
    { id: 'praise', e: '🌟', kind: 'thanks', from: 'Anil (your manager)', msg: 'Great job on the incident yesterday!',
      hiMsg: 'कल के इंसिडेंट में बहुत बढ़िया काम किया!', plan: 'धन्यवाद! पूरी टीम ने मिलकर किया — रवि और सारा ने जाँच में बहुत मदद की।',
      model: 'Thank you! It was a real team effort — Ravi and Sara helped a lot with the investigation.',
      keys: ['Thank you', 'team effort', 'helped a lot'] },
    { id: 'explain-ci', e: '🧑‍🏫', kind: 'ask', from: 'Tom (new colleague)', msg: 'Can you explain how our CI pipeline works? I’m new here.',
      hiMsg: 'हमारी CI पाइपलाइन कैसे काम करती है, समझा सकते हो? मैं नया हूँ।', plan: 'ज़रूर! कॉल पर दिखाना आसान रहेगा। कल सुबह 15 मिनट फ़्री हो? मैं समझा दूँगा।',
      model: 'Of course! It’s easier to show you on a call. Are you free for 15 minutes tomorrow morning? I’ll walk you through it.',
      keys: ['Of course', 'on a call', 'Are you free', 'walk you through'] },
    { id: 'late-report', e: '📄', kind: 'sorry', from: 'Maria (client)', msg: 'We haven’t received the monthly report yet.',
      hiMsg: 'हमें अभी तक मासिक रिपोर्ट नहीं मिली है।', plan: 'देरी के लिए माफ़ी। एक डेटा सोर्स में दिक्कत थी, अब ठीक हो गई है। आज 3 बजे तक रिपोर्ट मिल जाएगी।',
      model: 'Sorry for the delay. We had a problem with one of the data sources, but it’s fixed now. You’ll receive the report by 3 pm today.',
      keys: ['Sorry for the delay', 'but it’s fixed now', 'You’ll receive', 'by 3 pm'] },
    // ---- harder situations: disagree, say no, admit a mistake, escalate, ask to clarify ----
    { id: 'disagree-design', rp: 'rp-disagree', e: '🤔', kind: 'no', from: 'Ravi (senior engineer)', msg: 'I think we should move everything to Kubernetes this sprint.',
      hiMsg: 'मुझे लगता है इस स्प्रिंट में सब कुछ Kubernetes पर ले जाना चाहिए।', plan: 'अच्छा आइडिया है, पर इस स्प्रिंट में जोखिम ज़्यादा है। पहले एक छोटी सर्विस से शुरू करें, फिर बाक़ी अगले स्प्रिंट में?',
      model: 'I see the benefits, but moving everything this sprint feels risky to me. How about starting with one small service first? If that goes well, we can move the rest next sprint.',
      keys: ['I see the benefits', 'feels risky', 'How about', 'If that goes well'] },
    { id: 'my-mistake', rp: 'rp-my-mistake', e: '🙈', kind: 'sorry', from: 'Anil (your manager)', msg: 'The staging database was deleted this morning. Do you know what happened?',
      hiMsg: 'आज सुबह स्टेजिंग डेटाबेस डिलीट हो गया। पता है क्या हुआ?', plan: 'हाँ, मेरी ग़लती थी — क्लीनअप स्क्रिप्ट ग़लत एनवायरनमेंट पर चल गई। बैकअप से रिस्टोर कर रहा हूँ, एक घंटा लगेगा। आगे के लिए स्क्रिप्ट में चेक जोड़ूँगा।',
      model: 'Yes, that was my mistake — my clean-up script ran against the wrong environment. I’m restoring it from last night’s backup now, and it should take about an hour. To make sure it doesn’t happen again, I’ll add an environment check to the script.',
      keys: ['that was my mistake', 'I’m restoring', 'should take about', 'make sure it doesn’t happen again'] },
    { id: 'say-no-weekend', rp: 'rp-say-no', e: '🛑', kind: 'no', from: 'Sara (release manager)', msg: 'Could you work this Saturday to help with the release?',
      hiMsg: 'क्या इस शनिवार रिलीज़ में मदद के लिए काम कर सकते हो?', plan: 'माफ़ी, इस शनिवार परिवार का प्रोग्राम है। शुक्रवार देर तक रुक सकता हूँ, और रविवार को फ़ोन पर उपलब्ध रहूँगा।',
      model: 'I’m sorry, I can’t this Saturday because I have a family event. I can stay late on Friday to finish the preparation, and I’ll be available by phone on Sunday if something urgent comes up.',
      keys: ['I’m sorry, I can’t', 'because', 'I can stay late', 'if something urgent comes up'] },
    { id: 'clarify-task', e: '❓', kind: 'ask', from: 'Anil (your manager)', msg: 'Please make the pipeline faster.',
      hiMsg: 'कृपया पाइपलाइन को तेज़ करो।', plan: 'ज़रूर। बस साफ़ कर लूँ — कौन-सा हिस्सा धीमा लग रहा है, बिल्ड या टेस्ट? और कितना तेज़ चाहिए, कोई लक्ष्य है?',
      model: 'Sure, happy to look into it. Just to clarify: which part feels slow to you — the build or the tests? And do we have a target, for example under ten minutes?',
      keys: ['Just to clarify', 'which part', 'do we have a target', 'for example'] },
    { id: 'escalate', rp: 'rp-escalate', e: '📢', kind: 'ask', from: 'Kiran (teammate)', msg: 'The vendor still hasn’t answered our support ticket. It’s been three days.',
      hiMsg: 'वेंडर ने तीन दिन से हमारे सपोर्ट टिकट का जवाब नहीं दिया।', plan: 'यह ज़्यादा हो गया। मैं हमारे अकाउंट मैनेजर से बात करके इसे आगे बढ़ाता हूँ, और मैनेजर को CC करूँगा। तब तक workaround चालू रखो।',
      model: 'That’s too long. I’ll escalate it to our account manager at the vendor and copy Anil. In the meantime, let’s keep the workaround running so the team isn’t blocked.',
      keys: ['I’ll escalate it', 'copy', 'In the meantime', 'isn’t blocked'] },
    { id: 'deadline-check', e: '⏳', kind: 'update', from: 'Maria (client)', msg: 'Are we still on track for the go-live on the 15th?',
      hiMsg: 'क्या 15 तारीख़ का go-live अभी भी तय समय पर है?', plan: 'ज़्यादातर हाँ। एक जोखिम है — पेमेंट टेस्टिंग में दो दिन ज़्यादा लग सकते हैं। सोमवार तक पक्का बता दूँगा।',
      model: 'Mostly, yes. There is one risk: payment testing may take two extra days. I’ll confirm by Monday whether the 15th is still realistic, and I’ll let you know immediately if anything changes.',
      keys: ['Mostly, yes', 'There is one risk', 'I’ll confirm by', 'if anything changes'] },
    { id: 'thank-help', e: '🙏', kind: 'thanks', from: 'Priya (DBA)', msg: 'I’ve restored the backup for you. Let me know if you need anything else.',
      hiMsg: 'मैंने तुम्हारे लिए बैकअप रिस्टोर कर दिया है। और कुछ चाहिए तो बताना।', plan: 'बहुत धन्यवाद, इससे बहुत समय बचा। सब ठीक चल रहा है। अगली बार मैं ख़ुद करना सीखना चाहूँगा।',
      model: 'Thank you so much — that saved us a lot of time. Everything is working now. Next time, I’d love to learn how to do it myself, if you have a few minutes.',
      keys: ['Thank you so much', 'saved us a lot of time', 'I’d love to learn', 'if you have a few minutes'] },
    { id: 'reschedule', e: '🔁', kind: 'no', from: 'Tom (new colleague)', msg: 'Are we still meeting at 11 for the onboarding session?',
      hiMsg: 'क्या ऑनबोर्डिंग के लिए 11 बजे की मीटिंग अभी भी है?', plan: 'माफ़ी, एक इंसिडेंट आ गया है। क्या 2 बजे कर सकते हैं? तब तक यह डॉक्यूमेंट पढ़ लो।',
      model: 'Sorry, something urgent came up with an incident. Could we move it to 2 pm? In the meantime, you could read the onboarding document I shared yesterday.',
      keys: ['something urgent came up', 'Could we move it', 'In the meantime', 'you could'] },
    { id: 'security-alert', e: '🔐', kind: 'update', from: 'Security team', msg: 'We found an exposed API key in one of your repositories. Please act now.',
      hiMsg: 'तुम्हारी एक repository में एक खुली API key मिली है। तुरंत कार्रवाई करो।', plan: 'बताने के लिए धन्यवाद। मैंने key बंद कर दी है और नई बना दी है। repository से हटा दी है। आज शाम तक रिपोर्ट भेजूँगा।',
      model: 'Thanks for the alert. I’ve already revoked the key and created a new one, and I’ve removed it from the repository history. I’ll send you a short report by this evening.',
      keys: ['Thanks for the alert', 'I’ve already revoked', 'I’ve removed it', 'a short report'] },
    { id: 'budget-question', e: '💰', kind: 'update', from: 'Linda (finance)', msg: 'Why is the cloud bill 20% higher this month?',
      hiMsg: 'इस महीने क्लाउड का बिल 20% ज़्यादा क्यों है?', plan: 'मुख्य वजह लोड टेस्टिंग के लिए चलाए गए बड़े सर्वर हैं। वे अब बंद हैं। अगले महीने बिल फिर सामान्य होना चाहिए।',
      model: 'The main reason is the large servers we ran for load testing. They are switched off now, so next month’s bill should be back to normal. I can send you a breakdown if that helps.',
      keys: ['The main reason is', 'switched off now', 'should be back to normal', 'if that helps'] },
    { id: 'code-review-push', e: '💬', kind: 'no', from: 'Kiran (teammate)', msg: 'Can you just approve my PR? I don’t have time to fix the comments.',
      hiMsg: 'मेरा PR बस approve कर दो? comments ठीक करने का समय नहीं है।', plan: 'समझता हूँ, समय कम है। पर दो comments ज़रूरी हैं — एक सुरक्षा का मामला है। बाक़ी अगले PR में कर सकते हो। मैं मदद कर दूँ?',
      model: 'I understand you’re short on time. Two of the comments are important, though — one is a security issue. The others can wait for a follow-up PR. Would it help if we fixed them together?',
      keys: ['I understand', 'though', 'can wait for', 'Would it help if'] },
    { id: 'ask-leave', rp: 'rp-ask-leave', e: '🌴', kind: 'ask', from: 'You → Anil, your manager', msg: '(You start the message.) You want two days of leave next month.',
      hiMsg: '(तुम लिख रहे हो) अगले महीने दो दिन की छुट्टी चाहिए।', plan: 'नमस्ते अनिल, क्या मैं 12 और 13 तारीख़ को छुट्टी ले सकता हूँ? परिवार की शादी है। मेरा काम पहले पूरा कर दूँगा और प्रिया सँभाल लेगी।',
      model: 'Hi Anil, could I take two days of leave on the 12th and 13th of next month? It’s for a family wedding. I’ll finish my current tasks before then, and Priya has agreed to cover for me.',
      keys: ['could I take', 'leave on the', 'It’s for', 'cover for me'] },
  ];

  // situations (Item.kind) — the page groups the messages by these
  en.REPLY_KINDS = {
    update: ['📣', 'Updates & answers'], ask: ['🙋', 'Asking & clarifying'], no: ['🛑', 'Saying no & disagreeing'],
    sorry: ['🙏', 'Problems & apologies'], thanks: ['🌟', 'Thanks & praise'],
  };

  const has = (text, key) => en.norm(text).includes(en.norm(key));
  const load = () => SD.store.get('en-reply', {});

  function task(root, it, onNext, nextLabel) {
    const saved = load()[it.id];
    const ta = h('textarea', { class: 'fix-in', rows: 4, placeholder: 'Write your reply in English…' });
    if (saved) ta.value = saved.text;
    const out = h('div');
    const keys = h('div', { class: 'chipset rp-keys' });
    const paintKeys = () => { keys.innerHTML = ''; it.keys.forEach((k) => keys.append(h('span', { class: 'fchip' + (has(ta.value, k) ? ' on' : '') }, has(ta.value, k) ? '✓ ' : '', k))); };
    ta.addEventListener('input', paintKeys);
    paintKeys();
    const check = () => {
      const text = ta.value.trim();
      out.innerHTML = '';
      if (!text) { en.toast('Write your reply first — even two short sentences.'); return; }
      const all = load(); all[it.id] = { text, at: Date.now() }; SD.store.set('en-reply', all);
      const r = en.checkMessage ? en.checkMessage(text) : { issues: [], sents: 1 };
      if (en.weak) en.weak.log(text);
      const savedN = en.notebook ? en.notebook.fromWriting(text) : 0;
      const used = it.keys.filter((k) => has(text, k)).length;
      const tick = (ok, good, bad) => h('li', { class: ok ? 'ok' : 'warn' }, ok ? '✅ ' : '💡 ', ok ? good : bad);
      out.append(...[h('ul', { class: 'ex-checks' },
        tick(!r.issues.length, 'The checker found no common mistakes (it can’t catch everything — compare with the model below).', `${r.issues.length} thing${r.issues.length === 1 ? '' : 's'} to fix — see below.`),
        tick(used >= 2, `You used ${used} useful phrase${used === 1 ? '' : 's'} from the list.`, `Try to use 2 of the phrases above — they make the reply sound natural.`),
        tick(r.sents >= 2, 'Good length for a chat reply.', 'Add one more sentence: what happens next, or when you will update them.'),
        savedN ? h('li', { class: 'warn' }, '📓 ', `${savedN} sentence${savedN === 1 ? '' : 's'} saved to `, h('a', { href: '#/mistakes' }, 'My mistakes'), '.') : null),
      r.issues.length ? h('ul', { class: 'mw-changes' }, r.issues.map((x) => h('li', null, h('b', null, '“', x.str.trim(), '”'), ' — ', x.msg, x.better ? h('span', { class: 'muted' }, ' Try: ', x.better) : null, en.checkHiLine ? en.checkHiLine(x.msg) : null, en.checkLearnLink ? en.checkLearnLink(x.msg, x.cat) : null))) : null,
      h('div', { class: 'mini-title', style: { marginTop: '12px' } }, '👀 A model reply — compare, then say it out loud'),
      en.speakCheck(it.model, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(2); }),
      h('div', { class: 'w-row' },
        en.myPhrases ? h('button', { class: 'btn', type: 'button', onclick: (ev) => { it.model.split(/(?<=[.!?])\s+/).forEach((s) => en.myPhrases.add(s)); ev.target.textContent = '★ Saved'; } }, '☆ Save the model to My phrases') : null,
        it.rp ? h('a', { class: 'btn', href: '#/roleplay/' + it.rp }, '🎭 Now say it in a role-play') : null,
        h('button', { class: 'btn primary', type: 'button', onclick: onNext }, nextLabel || 'Next message →'))].filter((n) => n != null));
      en.xp.add(5); en.mark('reply');
    };
    root.append(h('div', { class: 'card rpl-card' },
      h('div', { class: 'rpl-msg' }, h('div', { class: 'small muted' }, it.e, ' ', /^You\b/.test(it.from) ? `✍️ You write first (${it.from.replace(/^You → /, 'to ')}):` : `${it.from} writes:`), h('div', { class: 'rpl-bubble' }, en.spk(it.msg), ' ', it.msg)),
      en.hiTextLine ? en.hiTextLine(it.hiMsg) : null,
      h('details', { class: 'rpl-plan' }, h('summary', null, '💭 What do I want to answer? (Hindi idea)'), h('div', { class: 'hi-m', lang: 'hi' }, it.plan)),
      h('div', { class: 'mini-title' }, '🧩 Useful phrases (try to use 2)'), keys,
      ta, h('div', { class: 'w-row' }, h('button', { class: 'btn primary', type: 'button', onclick: check }, '✅ Check my reply'),
        h('button', { class: 'btn', type: 'button', onclick: () => { ta.value = ''; paintKeys(); out.innerHTML = ''; } }, 'Clear')),
      out));
  }

  en.replyTask = task; // Daily 10 uses one reply as its last step

  SD.pages.reply = (app, id) => {
    const list = en.REPLIES;
    const done = load();
    app.append(h('section', { class: 'hero' },
      h('h1', null, '💬 Reply ', h('em', null, 'practice')),
      h('p', { class: 'lead' }, 'A message arrives from your manager, a client or a teammate. Read it, think of your answer (the Hindi idea helps), and write the reply in English. Then compare with a model reply.'),
      h('p', { class: 'hi-m', lang: 'hi' }, h('span', { class: 'hi-tag' }, 'हिंदी में'), ' असली ऑफ़िस मैसेज का जवाब लिखने का अभ्यास। पहले हिंदी में सोचो कि क्या कहना है, फिर अंग्रेज़ी में लिखो — ऊपर दिए phrases इस्तेमाल करो।')));
    let i = Math.max(0, list.findIndex((x) => x.id === id));
    if (!id) { const next = list.findIndex((x) => !done[x.id]); i = next < 0 ? 0 : next; }
    const stage = h('div');
    const nav = h('div', { class: 'section rpl-nav' });
    const show = () => {
      stage.innerHTML = ''; nav.innerHTML = '';
      const d = load();
      Object.entries(en.REPLY_KINDS).forEach(([kind, [e, label]]) => {
        const ks = list.map((x, k) => [x, k]).filter(([x]) => x.kind === kind);
        if (ks.length) nav.append(h('div', { class: 'rpl-group' }, h('span', { class: 'small muted' }, e, ' ', label, ` · ${ks.filter(([x]) => d[x.id]).length}/${ks.length}`),
          h('div', { class: 'chipset' }, ks.map(([x, k]) => h('button', { class: 'fchip' + (k === i ? ' on' : ''), type: 'button', title: x.msg, onclick: () => { i = k; show(); } }, d[x.id] ? '✓ ' : '', x.e, ' ', x.from.split(' ')[0])))));
      });
      task(stage, list[i], () => { i = (i + 1) % list.length; show(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    };
    app.append(h('p', { class: 'small muted' }, `${Object.keys(done).filter((k) => list.some((x) => x.id === k)).length} of ${list.length} messages answered`), nav, stage);
    show();
  };
})(window.SD);
