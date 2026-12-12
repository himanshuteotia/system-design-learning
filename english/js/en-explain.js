// 🗣️ Explain it in 3 sentences: one real work question a day. Speak or type your answer using a
// 3-part frame; the checker counts sentences, finds your connectors and common mistakes, then you
// compare with a model answer and say it out loud. Page: #/explain (today + your past answers).
// State: SD.store 'en-explain' = { day: { p: prompt index, text } }.
(function (SD) {
  'use strict';
  const { h } = SD;
  const en = SD.en;

  // frames: the three sentence starters for each kind of explanation
  const FRAMES = {
    problem: ['What happened: “The … stopped working / was slow…”', 'Why: “This happened because…”', 'Next: “So now we are… / Next, we will…”'],
    what: ['What it is: “X is a…”', 'Why we use it: “We use it because / to…”', 'Example: “For example, …”'],
    opinion: ['Your view: “I think we should…”', 'Reason: “because…” / “The main reason is…”', 'Result: “so… / That way, …”'],
    update: ['Done: “Yesterday I…”', 'Now: “Today I’m going to…”', 'Help: “I’m blocked by… / No blockers.”'],
    process: ['Step 1: “First, …”', 'Step 2: “Then, …”', 'Step 3: “Finally, …”'],
  };
  // [emoji, kind, question, model answer, Hindi of the question]
  const PROMPTS = [
    ['🐢', 'problem', 'The website was slow this morning. Explain it to your manager.', 'The website was slow for about an hour this morning. This happened because one database query was missing an index. We added the index, so the site is fast again and we are monitoring it.', 'आज सुबह वेबसाइट धीमी थी — मैनेजर को समझाओ।'],
    ['🐳', 'what', 'A new colleague asks: “What is Docker?”', 'Docker is a tool that packs an app and everything it needs into a container. We use it because the app then runs the same way on every machine. For example, the same container runs on my laptop and in production.', 'नया सहकर्मी पूछता है: “Docker क्या है?”'],
    ['📅', 'problem', 'Your task will be two days late. Tell your team lead.', 'My task will be about two days late. This is because the API we depend on changed last week. I’m updating the code now, so I expect to finish by Thursday.', 'तुम्हारा काम दो दिन देर से होगा — टीम लीड को बताओ।'],
    ['☁️', 'what', 'Explain what “the cloud” is to someone who is not technical.', 'The cloud means using computers in someone else’s data centre over the internet. Companies use it because they pay only for what they use and don’t buy servers. For example, Netflix runs on Amazon’s cloud.', 'किसी ग़ैर-तकनीकी व्यक्ति को “क्लाउड” समझाओ।'],
    ['🧪', 'opinion', 'Should the team write more automated tests? Give your opinion.', 'I think we should write more automated tests for the payment code. The main reason is that most of our bugs last month were there. That way, we can find problems before customers do.', 'क्या टीम को ज़्यादा ऑटोमेटेड टेस्ट लिखने चाहिए? अपनी राय दो।'],
    ['🗓️', 'update', 'Give your stand-up update for today.', 'Yesterday I finished the login page and opened a pull request. Today I’m going to fix the review comments and start on the logout flow. I have no blockers.', 'आज का स्टैंड-अप अपडेट दो।'],
    ['🚀', 'process', 'Explain how you deploy a change to production.', 'First, I open a pull request and a teammate reviews it. Then, the pipeline runs the tests and deploys it to staging. Finally, after a quick check on staging, we release it to production.', 'समझाओ कि तुम प्रोडक्शन में बदलाव कैसे डिप्लॉय करते हो।'],
    ['🔁', 'what', 'What is CI/CD? Explain it simply.', 'CI/CD is a way to test and release code automatically. We use it because it finds bugs early and makes releases small and safe. For example, every time I push code, the tests run and the app deploys to staging.', 'CI/CD क्या है? आसान शब्दों में समझाओ।'],
    ['💸', 'opinion', 'Your manager wants to cut the cloud bill. What do you suggest?', 'I think we should switch off the test servers at night and at weekends. The main reason is that nobody uses them then, but we still pay for them. That way, we could save around a third of the bill.', 'मैनेजर क्लाउड का बिल घटाना चाहते हैं — तुम्हारा सुझाव क्या है?'],
    ['🔥', 'problem', 'Payments failed for 20 minutes. Explain the incident.', 'Some payments failed for about twenty minutes this afternoon. This happened because an expired certificate blocked the connection to our payment provider. We renewed it, and now we have an alert so it won’t happen again.', '20 मिनट तक पेमेंट फ़ेल हुए — इंसिडेंट समझाओ।'],
    ['🧑‍💻', 'what', 'In an interview: “Tell me about your current role.”', 'I’m a DevOps engineer in a team of six. My main job is to keep our build and release pipeline fast and reliable. For example, last quarter I cut our deployment time from forty minutes to ten.', 'इंटरव्यू में: “अपनी अभी की भूमिका के बारे में बताइए।”'],
    ['🔐', 'process', 'Explain how a new joiner gets access to the systems.', 'First, the manager raises an access request in the service portal. Then, IT creates the accounts and adds the person to the right groups. Finally, the new joiner logs in and sets up two-factor authentication.', 'समझाओ कि नए कर्मचारी को सिस्टम का एक्सेस कैसे मिलता है।'],
    ['🤝', 'opinion', 'Should the team have stand-ups every day or three times a week?', 'I think three times a week is enough for our team. The main reason is that most of our tasks take several days, so daily updates repeat a lot. That way, we save time but still stay in sync.', 'स्टैंड-अप रोज़ हो या हफ़्ते में तीन बार?'],
    ['🐛', 'problem', 'A customer found a bug in the report page. Explain it to the support team.', 'Some customers see the wrong totals on the monthly report. This happens because the report uses the wrong time zone for the last day of the month. We are fixing it now, and the fix will be live tomorrow morning.', 'ग्राहक को रिपोर्ट पेज में बग मिला — सपोर्ट टीम को समझाओ।'],
    ['📦', 'what', 'What is an API? Explain it to a new colleague.', 'An API is a way for two programs to talk to each other. We use it because one system can ask another for data without knowing how it works inside. For example, our app calls the weather API to get today’s forecast.', 'API क्या है? नए सहकर्मी को समझाओ।'],
    ['📝', 'update', 'Write a short end-of-week update for your manager.', 'This week I finished the migration of the user service to the new cluster. Next week I’m going to move the payment service. I need approval for one extra test server by Tuesday.', 'मैनेजर के लिए हफ़्ते के अंत का छोटा अपडेट लिखो।'],
    ['🧭', 'process', 'Explain how you find the cause of a bug.', 'First, I try to reproduce the bug with the same steps the user took. Then, I check the logs and narrow it down to one change. Finally, I write a test that fails, fix the code, and check the test passes.', 'समझाओ कि तुम बग की वजह कैसे ढूँढते हो।'],
    ['🏠', 'opinion', 'Do you prefer working from home or from the office? Why?', 'I prefer working from the office two or three days a week. The main reason is that it’s easier to ask quick questions and solve problems together. That way, I can still focus at home on the other days.', 'घर से काम पसंद है या ऑफ़िस से? क्यों?'],
    ['📈', 'what', 'Explain what monitoring is and why we need it.', 'Monitoring means watching our systems all the time with graphs and alerts. We need it because we want to find problems before users tell us. For example, we get an alert when the error rate goes above one percent.', 'मॉनिटरिंग क्या है और क्यों ज़रूरी है — समझाओ।'],
    ['⏳', 'problem', 'The build pipeline takes 40 minutes. Explain the problem and a fix.', 'Our build pipeline now takes about forty minutes. This is because all the tests run one after another. So next sprint we will run them in parallel, which should cut the time to around fifteen minutes.', 'बिल्ड पाइपलाइन 40 मिनट लेती है — समस्या और हल समझाओ।'],
    ['🌿', 'what', 'What is a Git branch? Explain it simply.', 'A Git branch is a separate copy of the code where you can work safely. We use it because our changes don’t affect the main code until they are reviewed. For example, I create a new branch for every ticket.', 'Git ब्रांच क्या है? आसान शब्दों में समझाओ।'],
    // ---------------- DevOps & cloud (your job) ----------------
    ['☸️', 'what', 'A new colleague asks: “What is Kubernetes?”', 'Kubernetes is a system that runs and manages many containers for us. We use it because it restarts broken containers and adds more when traffic grows. For example, if one server dies, Kubernetes moves the app to another one.', 'नया सहकर्मी पूछता है: “Kubernetes क्या है?”'],
    ['🧱', 'what', 'Explain Infrastructure as Code to your manager.', 'Infrastructure as Code means we describe our servers and networks in code files. We use it because every environment is built the same way, and every change is reviewed. For example, we create a new test environment in ten minutes from the same files.', 'मैनेजर को Infrastructure as Code समझाओ।'],
    ['📁', 'what', 'What is an Azure resource group? Explain it simply.', 'A resource group is a folder in Azure that keeps related resources together. We use it because we can manage, secure and delete them as one unit. For example, all the parts of the payment service live in one resource group.', 'Azure resource group क्या है? आसान शब्दों में समझाओ।'],
    ['💥', 'problem', 'Last night’s deployment failed. Explain what happened.', 'Last night’s deployment failed halfway. This happened because a database migration took longer than the timeout. We rolled back, and today we are splitting the migration into smaller steps.', 'कल रात की डिप्लॉयमेंट फ़ेल हुई — बताओ क्या हुआ।'],
    ['🔑', 'problem', 'A certificate expired and the site showed an error. Explain it.', 'Our website showed a security error for about thirty minutes. This happened because the TLS certificate expired and nobody got a reminder. We renewed it, and now we have an alert thirty days before expiry.', 'सर्टिफ़िकेट एक्सपायर हुआ और साइट पर एरर आया — समझाओ।'],
    ['💾', 'problem', 'The server ran out of disk space. Explain it to your team.', 'One of our servers ran out of disk space this morning. This happened because old log files were never deleted. I cleaned them up, so next we will add automatic log rotation.', 'सर्वर की डिस्क भर गई — टीम को समझाओ।'],
    ['🔄', 'process', 'Explain how a blue-green deployment works.', 'First, we run the new version next to the old one, in a second environment. Then, we test it and move the traffic to the new version. Finally, if something is wrong, we switch the traffic back in seconds.', 'ब्लू-ग्रीन डिप्लॉयमेंट कैसे काम करता है — समझाओ।'],
    ['🚨', 'process', 'Explain what you do when you get paged at night.', 'First, I check the alert and how many users are affected. Then, I follow the runbook and update the incident channel. Finally, once it is stable, I write a short summary for the morning.', 'रात में अलर्ट (page) आए तो तुम क्या करते हो — समझाओ।'],
    ['🔐', 'what', 'Explain “least privilege” to a developer.', 'Least privilege means every person and app gets only the access it really needs. We use it because a stolen password then does much less damage. For example, the build agent can deploy to staging, but not delete the database.', 'डेवलपर को “least privilege” समझाओ।'],
    ['📊', 'what', 'What is the difference between monitoring and observability?', 'Monitoring tells us when something we expected goes wrong. Observability helps us understand problems we did not expect, from logs, metrics and traces. For example, monitoring says “errors are high”; observability helps us find which service causes them.', 'मॉनिटरिंग और ऑब्ज़र्वेबिलिटी में क्या फ़र्क़ है?'],
    ['💰', 'opinion', 'Should we use reserved instances to save money?', 'I think we should use reserved instances for the servers that run all the time. The main reason is that they cost about forty percent less. That way, we save money without changing anything for the users.', 'पैसे बचाने के लिए reserved instances लें या नहीं?'],
    ['☁️', 'opinion', 'Should we move this service to the cloud or keep it on our own servers?', 'I think we should move it to the cloud. The main reason is that our own servers are old and hard to scale. That way, we can grow quickly when traffic goes up and stop buying hardware.', 'यह सर्विस क्लाउड पर ले जाएँ या अपने सर्वर पर रखें?'],
    ['🗓️', 'update', 'Give your stand-up update as a DevOps engineer.', 'Yesterday I upgraded the staging cluster and fixed the failing pipeline. Today I’m going to set up alerts for the new payment service. I’m blocked on firewall access, so I’ll ask the network team.', 'DevOps इंजीनियर के रूप में स्टैंड-अप अपडेट दो।'],
    ['🧯', 'problem', 'Explain an incident to a non-technical manager.', 'Customers could not log in for about fifteen minutes. This happened because a configuration change went live with a mistake. We undid the change, and now every change needs a second person to review it.', 'ग़ैर-तकनीकी मैनेजर को इंसिडेंट समझाओ।'],
    ['📦', 'what', 'What is a container image registry?', 'A registry is a store where we keep our container images. We use it because every server can download the same tested image. For example, the pipeline pushes a new image, and Kubernetes pulls it from the registry.', 'कंटेनर इमेज रजिस्ट्री क्या है?'],
    ['🧪', 'process', 'Explain what a CI pipeline does when you push code.', 'First, the pipeline builds the code and runs the unit tests. Then, it scans for security problems and builds a container image. Finally, if everything is green, it deploys the image to staging.', 'कोड पुश करने पर CI पाइपलाइन क्या करती है — समझाओ।'],
    ['⚖️', 'what', 'What is a load balancer? Explain it simply.', 'A load balancer spreads incoming requests across several servers. We use it because no single server gets too much traffic, and one broken server does not stop the site. For example, our app runs on three servers behind one load balancer.', 'लोड बैलेंसर क्या है? आसान शब्दों में समझाओ।'],
    ['🔁', 'opinion', 'Should we automate the monthly server patching?', 'I think we should automate it. The main reason is that we do the same steps by hand every month, and mistakes happen. That way, patching is faster, safer and nobody has to stay late.', 'हर महीने की सर्वर पैचिंग ऑटोमेट करें या नहीं?'],
    ['🙋', 'update', 'Ask your manager for help with a blocker.', 'I’m blocked on the database migration because I don’t have production access. I’ve asked IT, but there is no reply yet. Could you help me get access by tomorrow, so we can keep the release date?', 'रुकावट के लिए मैनेजर से मदद माँगो।'],
    ['🎤', 'what', 'In an interview: “Explain a project you are proud of.”', 'I’m proud of moving our deployments from manual scripts to a CI/CD pipeline. I did it because releases were slow and often broke on Fridays. As a result, we now deploy ten times a week, and failed releases dropped by half.', 'इंटरव्यू में: “ऐसा प्रोजेक्ट बताइए जिस पर आपको गर्व है।”'],
  ];

  const KIND_NAME = { problem: 'Explain a problem', what: 'Explain what something is', opinion: 'Give your opinion', update: 'Give an update', process: 'Explain a process' };
  const load = () => SD.store.get('en-explain', {});
  const todayIdx = () => (en.today() * 7) % PROMPTS.length;

  // the challenge card; opts.onDone(text) after the first check
  en.explainChallenge = (root, opts = {}) => {
    let idx = opts.idx != null ? opts.idx : todayIdx();
    const card = h('div', { class: 'card ex-card' });
    root.append(card);
    const paint = () => {
      const [e, kind, q, model, hiQ] = PROMPTS[idx];
      const saved = (load()[en.today()] || {});
      card.innerHTML = '';
      const ta = h('textarea', { class: 'fix-in ex-in', rows: 4, placeholder: 'Write 3 short sentences — or press 🎙️ and speak, then add full stops.' });
      if (saved.p === idx && saved.text) ta.value = saved.text;
      const out = h('div');
      const mic = h('button', { class: 'btn', type: 'button' }, '🎙️ Speak');
      mic.addEventListener('click', () => {
        if (!en.canListen) { en.toast('Speech recognition is not available in this browser — please type.'); return; }
        mic.textContent = '👂 Listening… (speak, then pause)'; mic.disabled = true;
        en.listen().promise.then((alts) => { ta.value = (ta.value ? ta.value.trim() + ' ' : '') + alts[0]; }).catch(() => en.toast('I didn’t hear anything. Try again, a bit closer to the mic.'))
          .finally(() => { mic.textContent = '🎙️ Speak'; mic.disabled = false; });
      });
      const check = () => {
        const text = ta.value.trim();
        if (!text) return;
        const all = load(); all[en.today()] = { p: idx, text }; SD.store.set('en-explain', all);
        const r = en.checkMessage ? en.checkMessage(text) : { sents: text.split(/[.!?]+/).filter((x) => x.trim()).length, conns: [], issues: [], avg: 0 };
        const tick = (ok, good, bad) => h('li', { class: ok ? 'ok' : 'warn' }, ok ? '✅ ' : '💡 ', ok ? good : bad);
        out.innerHTML = '';
        out.append(h('ul', { class: 'ex-checks' },
          tick(r.sents >= 3 && r.sents <= 4, `${r.sents} sentences — good structure.`, r.sents < 3 ? `${r.sents} sentence${r.sents === 1 ? '' : 's'} — try to give all 3 parts, each in its own sentence (end each with a full stop).` : `${r.sents} sentences — try to say it in 3. Short is clear.`),
          tick(r.conns.length >= 2, `Connectors: ${r.conns.map((c) => c.w).join(', ')} — your ideas are joined.`, r.conns.length ? `Only one connector (${r.conns[0].w}). Add one more: because, so, then, for example…` : 'No connectors yet. Join your ideas with: because, so, then, for example…'),
          tick(!r.avg || r.avg <= 20, 'Your sentences are short and easy to follow.', `Your sentences are long (about ${r.avg} words). Split them — 10 to 15 words is easy to follow.`),
          ...(r.issues || []).filter((i) => i.cat !== 'clarity').slice(0, 3).map((i) => h('li', { class: 'warn' }, '🩹 ', h('b', null, i.str), ' — ', i.msg, i.better ? h('span', { class: 'muted' }, ' Try: ', i.better) : null, en.checkHiLine ? en.checkHiLine(i.msg) : null, en.checkLearnLink ? en.checkLearnLink(i.msg, i.cat) : null))),
          h('div', { class: 'mini-title', style: { marginTop: '10px' } }, '👀 A model answer — compare, then say it out loud'),
          en.speakCheck(model, (p) => { en.mark('speak'); if (p >= 70) en.xp.add(3); }));
        en.xp.add(5);
        en.mark('explain');
        const saved = en.notebook ? en.notebook.fromWriting(text) : 0;
        if (en.weak) en.weak.log(text);
        if (saved) out.querySelector('.ex-checks').append(h('li', { class: 'warn' }, '📓 ', `${saved} sentence${saved === 1 ? '' : 's'} saved to `, h('a', { href: '#/mistakes' }, 'My mistakes'), ' — you will practise fixing ', saved === 1 ? 'it' : 'them', ' in Daily 10.'));
        if (opts.onDone) opts.onDone(text);
      };
      card.append(...[ // filter: the Hindi line is null when Hindi is switched off
        h('div', { class: 'w-row', style: { justifyContent: 'space-between' } }, h('span', { class: 'mini-title' }, '🗣️ ' + KIND_NAME[kind]),
          h('button', { class: 'btn small-btn', type: 'button', onclick: () => { idx = (idx + 1) % PROMPTS.length; paint(); } }, '↻ Another question')),
        h('div', { class: 'ex-q' }, e, ' ', q),
        hiQ && en.hiTextLine ? en.hiTextLine(hiQ) : null,
        h('ol', { class: 'ex-frame' }, FRAMES[kind].map((f) => h('li', null, f))),
        ta, h('div', { class: 'w-row' }, mic, h('button', { class: 'btn primary', type: 'button', onclick: check }, 'Check my answer')), out].filter(Boolean));
    };
    paint();
  };

  SD.pages.explain = (app) => {
    app.append(h('section', { class: 'hero' },
      h('h1', null, '🗣️ Explain it in ', h('em', null, '3 sentences')),
      h('p', { class: 'lead' }, 'One real work question a day. Say what it is or what happened, then why, then an example or the next step — one short sentence each. Speak or type, check it, then compare with a model answer.')));
    en.explainChallenge(app);
    const past = Object.entries(load()).sort((a, b) => b[0] - a[0]);
    if (past.length) app.append(en.section(`📒 Your answers (${past.length})`, null, h('div', { class: 'nb-list' }, past.slice(0, 30).map(([d, x]) => h('div', { class: 'nb-item' },
      h('div', { class: 'nb-head' }, h('b', null, PROMPTS[x.p] ? PROMPTS[x.p][0] + ' ' + PROMPTS[x.p][2] : ''), h('span', { class: 'small muted' }, new Date(d * 86400000).toLocaleDateString())),
      h('div', null, x.text))))));
  };
})(window.SD);
