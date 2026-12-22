// Guided Azure lessons, part 1: the basics, access, running the shop, shipping and watching it. Format: see js/guide.js.
// One story runs through all of them: a small lamp shop moves its website to Azure (names like rg-shop-app-dev match the full notes).
(function (SD) {
  'use strict';
  SD.guide.add([

    // ───────────── The basics ─────────────
    {
      id: 'az-what-is-cloud', mins: 7, title: 'What is the cloud?',
      story: '<p>A small lamp shop has a website. It runs on one computer under the desk in the office.</p><p>In December many people buy lamps. The computer is too slow, and the website stops. In January it is quiet again.</p>',
      guess: ['What would help the shop most?', ['Buy one computer for the busiest day', 'Rent more computers in December, and give them back in January', 'Close the website in December'], 1, 'Renting by the hour is the main idea of the cloud.'],
      steps: [
        {
          h: 'You rent computers, you don’t buy them',
          t: 'Microsoft has big buildings full of computers. Such a building is a {{datacenter}}. With <b>Azure</b> you rent a part of it. You ask for a computer on a website or with a command, and you have it in a few minutes.',
          see: { type: 'two', a: { h: 'Your own computer', items: ['order it and wait for weeks', 'pay everything at the start', 'you repair it'] }, b: { h: 'Azure', tone: 'good', items: ['ready in minutes', 'pay while you have it', 'Microsoft repairs it'] } },
          q: ['The shop rents a computer for December and deletes it in January. What do they pay?', ['The price for a full year', 'About one month', 'Nothing, the cloud is free'], 1, 'You pay for the time you have it. If you forget to delete it, you keep paying.'],
        },
        {
          h: 'You decide how much Microsoft does for you',
          t: 'There are three levels. Think of pizza:',
          see: { type: 'table', head: ['Level', 'Pizza', 'In Azure', 'You take care of'], rows: [['<b>IaaS</b>', 'You get a kitchen and cook', 'Virtual machine', 'Windows or Linux, updates, your app'], ['<b>PaaS</b>', 'It is delivered, you set the table', 'App Service', 'Only your app and your data'], ['<b>SaaS</b>', 'You eat in a restaurant', 'Microsoft 365', 'Only your data and who can sign in']] },
          q: ['The shop has one developer and no time for Windows updates. Which level fits its own website?', ['IaaS, a virtual machine', 'PaaS, for example App Service', 'SaaS, for example Microsoft 365'], 1, 'With PaaS you bring only the code. Azure does the updates.'],
        },
        {
          h: 'Two things are always your job',
          t: 'Whatever you rent, two things stay with you: <b>your data</b> and <b>who can sign in</b>. If someone steals Asha’s password, Microsoft can’t know that it isn’t Asha.',
          see: { type: 'play', id: 'shared-resp', cap: 'Who takes care of what?' },
          q: ['A former colleague can still sign in and deletes files. Whose job was it to stop this?', ['Microsoft’s job', 'The shop’s job', 'The internet provider’s job'], 1, 'Access is always your side. That is why the next lessons talk so much about it.'],
        },
      ],
      say: ['Your friend asks: “What is the cloud?” Answer without difficult words.', 'You rent computers from a big company like Microsoft and pay for the time you use them. You can get more in a few minutes and give them back. The company repairs the machines, but your data and your users stay your job.'],
      do: { t: 'Write down three online services your team uses. Next to each one write IaaS, PaaS or SaaS, and what your team must still take care of.', done: 'each service has “our data” and “who can sign in” on your list.' },
      recap: ['Cloud = rent, don’t buy. You pay while you have it.', 'IaaS → PaaS → SaaS: Microsoft does more, you control less.', 'Your data and your users are always your job.'],
      hi: 'क्लाउड का मतलब है कंप्यूटर खरीदना नहीं, किराए पर लेना। IaaS से SaaS तक Microsoft का काम बढ़ता है और आपका कम होता है। पर आपका डेटा और किसे साइन-इन करने देना है — यह हमेशा आपकी ज़िम्मेदारी है।',
    },

    {
      id: 'az-global', mins: 7, title: 'Where does your app live?',
      story: '<p>The shop moves to Azure. Azure asks: <q>Which region?</q> You see a long list: East US, West Europe, UAE North…</p><p>Most customers live in Dubai. You are in a hurry and take the first one, East US.</p>',
      guess: ['What will the customers in Dubai notice?', ['Nothing, the internet is equally fast everywhere', 'Each click takes longer', 'Prices are shown in dollars'], 1, 'The signal travels to America and back for each click.'],
      steps: [
        {
          h: 'A region is a place on the map',
          t: 'A {{region}} is an area with datacenters that are close together. Choose one <b>near your users</b>. The waiting time is called {{latency}}, and distance makes it longer.',
          see: { type: 'play', id: 'latency', cap: 'Distance is waiting time' },
          q: ['Your users are in Dubai. Which region do you look at first?', ['UAE North', 'East US', 'The cheapest one in the world'], 0, 'Near the users first. Then check if the services you need exist there, if the law allows it, and the price.'],
        },
        {
          h: 'What if one building burns?',
          t: ['Many regions have three or more {{availability zone|availability zones}}. A zone is a separate building with its own power. Run two copies of your app in two zones. If one building has no power, the other one still works.'],
          see: { type: 'tree', rows: [[0, '🌍', 'Region: UAE North', ''], [1, '🏢', 'Zone 1', 'copy A of your app'], [1, '🏢', 'Zone 2', 'copy B of your app'], [1, '🏢', 'Zone 3', '']] },
          q: ['Zone 1 has no power. The app runs in zone 1 and zone 2. What do customers see?', ['The website is down', 'The website still works', 'They must choose a zone'], 1, 'Copy B in zone 2 takes the traffic.'],
        },
        {
          h: 'What if the whole region has a problem?',
          t: 'This is rare. But if your business can’t stop at all, keep a copy in a <b>second region</b>. It costs more and it is more work. A small shop usually starts with zones, plus a backup in another region.',
          see: { type: 'play', from: 'az-global', cap: 'Test it: which copy survives which disaster?' },
          q: ['A small lamp shop starts on Azure. What is a sensible choice?', ['One copy, and hope', 'Copies in two zones, and a backup in another region', 'Full copies in as many regions as possible'], 1, 'It protects against the usual problems for a fair price.'],
        },
      ],
      say: ['Explain the difference between a zone and a region to a teammate.', 'A region is a place, like UAE North. A zone is a separate building inside that region. Two zones protect you if one building fails. Two regions protect you if the whole area fails.'],
      do: { t: ['Open <a href="https://portal.azure.com" target="_blank" rel="noopener">Azure Cloud Shell</a> and list the regions. Find the one nearest to your users.'], code: 'az account list-locations \\\n  --query "[?metadata.regionType==\'Physical\'].{name:name, place:metadata.physicalLocation}" -o table', lang: 'bash', after: 'No Azure account yet? Search the web for “Azure geographies” and find it on the map.', done: 'you can name your region and give one reason for it.' },
      recap: ['Choose a region near your users.', 'Two zones protect you when one building fails.', 'A second region protects you when a whole area fails, but it costs more.'],
      hi: 'रीजन यूज़र के पास चुनें, ताकि इंतज़ार कम हो। दो ज़ोन में कॉपी रखने से एक इमारत बंद होने पर भी ऐप चलता है। पूरे इलाके की समस्या से बचने के लिए दूसरा रीजन चाहिए, पर वह महँगा है।',
    },

    {
      id: 'az-hierarchy', mins: 7, title: 'Folders for everything',
      story: '<p>After three months the shop has 40 things in Azure. Test databases, real databases, old websites.</p><p>You want to delete the test things. You find <code>database1</code>, <code>database2</code> and <code>db-new</code>. Which one is real?</p>',
      guess: ['What was missing?', ['A clear structure', 'A bigger subscription', 'More databases'], 0, 'Azure gives you folders. You have to use them from the first day.'],
      steps: [
        {
          h: 'Four levels, like folders',
          t: 'Everything you create is a {{resource}}. Each resource lives in a {{resource group}}. The groups live in a {{subscription}}. At the top is your {{tenant}}.',
          see: { type: 'tree', rows: [[0, '🏛️', 'Tenant', 'the lamp shop: all people and apps'], [1, '💳', 'Subscription: shop-test', 'has its own bill'], [2, '📁', 'Resource group: rg-shop-app-dev', ''], [3, '🌐', 'Web app', ''], [3, '🗄️', 'Database', ''], [1, '💳', 'Subscription: shop-prod', 'has its own bill']] },
          q: ['Where do you see a separate bill?', ['At each web app', 'At each subscription', 'At each resource group, because it is a folder'], 1, 'So “test” and “real” in two subscriptions means two clear bills.'],
        },
        {
          h: 'Things that die together live together',
          t: 'Put resources in one group if you will delete them together. When a test is over, delete the <b>group</b>, and everything inside it is gone. That is easy, and also dangerous.',
          see: { type: 'sort', ask: 'Which group does each thing belong to?', bins: ['rg-shop-app-dev', 'rg-shop-app-prod'], items: [
            ['The website you use for testing', 0, 'It is part of the test. You will delete it one day.'],
            ['The database with real orders', 1, 'It must never be in the same group as test things.'],
            ['A test database for one week', 0, 'After the week you delete it with the whole group.'],
          ] },
          q: ['You delete a resource group. What happens to the database inside?', ['It moves to another group', 'It is deleted too', 'Azure keeps it running'], 1, 'Deleting a group deletes everything in it. Always look inside first.'],
        },
        {
          h: 'Settings flow down',
          t: 'If you give Asha the right to read a <b>subscription</b>, she can read every group and every resource in it. Rights and rules go down the tree. They never go up.',
          see: { type: 'play', from: 'az-hierarchy', cap: 'Give a role at a level and see where it works' },
          q: ['Asha may read the group <code>rg-shop-app-dev</code>. Can she read the group <code>rg-shop-app-prod</code>?', ['Yes, it is the same shop', 'No, rights go down, not to the side', 'Yes, because both groups are in the same tenant'], 1, 'Her right starts at one group and goes down from there.'],
        },
      ],
      say: ['Why do we use two subscriptions, one for test and one for real?', 'Each subscription has its own bill and its own rights. So nobody deletes real data during a test, and we see how much testing costs.'],
      do: { t: 'Look at the structure you can see. These commands only read, they change nothing.', code: 'az account list -o table      # your subscriptions\naz group list -o table        # the resource groups in the current one', lang: 'bash', after: 'No account? Draw the tree for your own project on paper: tenant, subscriptions, groups.', done: 'you can say which group holds something real, and which group could be deleted.' },
      recap: ['Tenant → subscription → resource group → resource.', 'Delete together? Then put it in the same resource group.', 'Rights and rules flow down the tree.'],
      hi: 'क्रम याद रखें: टेनेंट → सब्सक्रिप्शन → रिसोर्स ग्रुप → रिसोर्स। जो चीज़ें साथ मिटानी हैं, उन्हें एक ही ग्रुप में रखें। अनुमति और नियम ऊपर से नीचे जाते हैं।',
    },

    {
      id: 'az-account', mins: 6, title: 'Start without a bill shock',
      story: '<p>You create an Azure account with your credit card and try a big virtual machine. On Friday you close the browser.</p><p>At the end of the month you get a bill for 200 dollars.</p>',
      guess: ['Why did it cost money? You closed the browser.', ['The browser was the problem', 'The machine kept running', 'Microsoft made a mistake'], 1, 'Closing the page doesn’t delete anything. The machine worked for nobody, all month.'],
      steps: [
        {
          h: 'You pay while a thing exists',
          t: 'Many resources cost money every hour, also when nobody uses them. The safest habit: put each test in its own {{resource group}}, and delete the group on the same day.',
          see: { type: 'code', lang: 'bash', c: '# start a test\naz group create --name rg-test-monday --location uaenorth\n\n# ...try things in this group...\n\n# finish: this deletes everything in the group\naz group delete --name rg-test-monday' },
          q: ['What is the best way to finish a test?', ['Close the browser', 'Delete the resource group', 'Stop the web app and keep the rest for later'], 1, 'With the group gone, nothing is left that can cost money.'],
        },
        {
          h: 'A budget warns you. It doesn’t stop anything.',
          t: 'Set a {{budget}} on the first day, for example 20 dollars. Azure sends you an email at 50%, 80% and 100%. But your machines <b>keep running</b>. You must act yourself.',
          see: { type: 'play', id: 'budget', cap: 'What happens when you pass the budget?' },
          q: ['Your budget is 20 dollars and you reach it. What does Azure do?', ['It switches off the big machines', 'It sends an email, and everything keeps running', 'It pays the rest for you'], 1, 'This surprises many people. A budget is an alarm, not a brake.'],
        },
        {
          h: 'At work, don’t use your own card',
          t: 'Ask your company’s cloud team for a <b>sandbox subscription</b>. It is made for tests, and the company pays. For learning at home, Azure has a free offer for new users. Read its current rules first, because they change.',
          q: ['You want to try something for work. What do you do?', ['Use your own credit card', 'Ask for a sandbox subscription', 'Create a small resource in the company’s real shop'], 1, 'It is safe, it is paid by the company, and you can’t break the real shop.'],
        },
      ],
      say: ['Give a new colleague two rules for tests in Azure.', 'Put every test in its own resource group and delete the group on the same day. Set a budget, but remember that it only sends an email. It doesn’t stop the machines.'],
      do: { t: 'In the Azure Portal, search for <b>Budgets</b> and create one for your subscription. Choose a small amount and add your email.', after: 'No account? Write down the names of three test groups you would make this week.', done: 'you see the budget in the list, with an alert at 80%.' },
      recap: ['You pay while a resource exists, not only while you use it.', 'One test = one resource group. Delete it on the same day.', 'A budget warns. It doesn’t stop.'],
      hi: 'रिसोर्स जब तक मौजूद है, पैसे लगते रहते हैं — ब्राउज़र बंद करने से कुछ नहीं मिटता। हर टेस्ट अलग रिसोर्स ग्रुप में करें और उसी दिन मिटा दें। बजट सिर्फ़ चेतावनी देता है, कुछ रोकता नहीं।',
    },

    // ───────────── Who may do what ─────────────
    {
      id: 'az-identity', mins: 8, title: 'Who is knocking?',
      story: '<p>The shop’s website must read orders from the database. A developer writes the database password into the code.</p><p>The code goes to GitHub. The next morning, strangers have the customer list.</p>',
      guess: ['What is the best way to prevent this?', ['Use a longer password', 'Let the website sign in without any password', 'Keep the password in a private repository on GitHub'], 1, 'A password that doesn’t exist can’t be stolen.'],
      steps: [
        {
          h: 'Azure always asks: who are you?',
          t: 'Before anything happens, Azure wants to know <b>who</b> is asking. This is an {{identity}}. People have one, and apps have one too. The list of all of them is <b>Microsoft Entra ID</b>.',
          see: { type: 'table', head: ['Who', 'Identity', 'How they prove it'], rows: [['Asha', 'user', 'password + phone ({{MFA}})'], ['The website', '{{managed identity}}', 'nothing to store, Azure does it'], ['A pipeline on GitHub', 'app with a trust rule', 'a short-lived ticket, no password']] },
          q: ['Which of these can have an identity in Entra ID?', ['Only apps', 'People and apps', 'Only people who have an email address'], 1, 'Apps also need rights, so they also need a name that Azure knows.'],
        },
        {
          h: 'Managed identity: no password at all',
          t: 'You switch it on for the website. Azure then knows this app. When the app needs the database, it asks Azure for a short-lived ticket. There is nothing to write in the code.',
          see: { type: 'trace', rows: [['app', 'I am <code>app-shop-dev</code>. I need a ticket for the database.'], ['azure', 'I know you. Here is a ticket, valid for a short time.'], ['app', 'Database, here is my ticket.'], ['azure', 'The ticket is real, and this app may read orders. Here you are.', 'good']] },
          q: ['The code is on GitHub for everybody. The website uses a managed identity. What can a stranger steal from the code?', ['The database password', 'The managed identity', 'No password, because there is none'], 2, 'That is the big win. Leaked code is still bad, but it opens no door.'],
        },
        {
          h: 'For people: groups and a second proof',
          t: 'Don’t give rights to Asha. Give them to the group <b>shop-support</b>, and put Asha in it. When she leaves, remove her from the group, and all rights are gone. And switch on {{MFA}} for everyone. Then a stolen password alone is not enough.',
          q: ['Asha changes to another team. What do you do?', ['Look for her name in 40 resources', 'Remove her from the group shop-support', 'Change the passwords of the whole team'], 1, 'One change and it is finished. This only works if you used groups from the start.'],
        },
      ],
      say: ['Explain why the website should use a managed identity.', 'With a managed identity, the website signs in without a password. Azure gives it a short-lived ticket. So there is no password in the code that someone could steal.'],
      do: { t: 'Look at who you are in Azure, and what you own there. The commands only read.', code: 'az ad signed-in-user show --query "{name:displayName, id:id}" -o table\naz ad signed-in-user list-owned-objects --query "[].displayName" -o tsv   # things you own', lang: 'bash', after: 'No account? Search your own project for the words <code>password</code> and <code>key</code>. Each hit could become a managed identity.', done: 'you know one place where a password could be replaced.' },
      recap: ['Azure always asks first: who are you?', 'Apps use a managed identity. There is no password to steal.', 'People get rights through groups, and sign in with MFA.'],
      hi: 'Azure पहले पूछता है: आप कौन हैं? ऐप के लिए मैनेज्ड आइडेंटिटी रखें — कोड में कोई पासवर्ड नहीं, तो चोरी भी नहीं। लोगों को अनुमति ग्रुप के ज़रिए दें और सबके लिए MFA चालू करें।',
    },

    {
      id: 'az-rbac', mins: 8, title: 'What are you allowed to do?',
      story: '<p>A new colleague needs to restart the test website. It is late, so you give them the role <b>Owner</b> on the whole subscription.</p><p>The next day they click on the wrong line and delete the real shop.</p>',
      guess: ['What was the real mistake?', ['The colleague clicked too fast', 'The colleague had far more rights than needed', 'The colleague had not finished the Azure training yet'], 1, 'People will click on the wrong line one day. Small rights make this a small problem.'],
      steps: [
        {
          h: 'Who + what + where',
          t: 'Every right in Azure is one sentence with three parts: <b>who</b> may do <b>what</b>, and <b>where</b>. The “what” is a {{role}}. The “where” is a {{scope}}. The system is called RBAC.',
          see: { type: 'table', head: ['Who', 'What (role)', 'Where (scope)'], rows: [['group shop-developers', 'Contributor', 'rg-shop-app-dev'], ['group shop-support', 'Reader', 'rg-shop-app-prod'], ['the website', 'Key Vault Secrets User', 'kv-shop-prod']] },
          q: ['“Asha is a Contributor.” What is missing in this sentence?', ['Who', 'Where', 'Nothing'], 1, 'Contributor on one test group is harmless. On the whole subscription it is not.'],
        },
        {
          h: 'Three roles you will see every day',
          t: ['<b>Reader</b> can look. <b>Contributor</b> can create, change and delete. <b>Owner</b> can do that too, and can also give rights to others.', 'Start with Reader. Go up only when somebody really needs it.'],
          see: { type: 'sort', ask: 'Which role is enough?', bins: ['Reader', 'Contributor', 'Owner'], items: [
            ['Asha wants to see if the website is running', 0, 'She only looks.'],
            ['A developer creates test databases', 1, 'Create and delete, but no need to give rights to others.'],
            ['The team lead gives new colleagues access', 2, 'Only a few people should have this. Azure also has smaller roles for giving access.'],
          ] },
          q: ['A Contributor tries to give a friend access. What happens?', ['It works', 'It fails', 'It works for one day'], 1, 'A Contributor can change things, but not who has access.'],
        },
        {
          h: 'Managing a thing is not reading its data',
          t: 'This one surprises almost everybody. You are Owner of a storage account. You open a file with your own sign-in and get <b>403, not allowed</b>. Why? Owner manages the <b>box</b>. To read what is <b>in</b> the box, you need a data role, for example <i>Storage Blob Data Reader</i>.',
          see: { type: 'play', id: 'rbac-calc', cap: 'Combine roles and see what you may do' },
          q: ['You are Owner, but you get 403 when you read a file. What do you add?', ['A second Owner role', 'A data role such as Storage Blob Data Reader', 'The role Contributor'], 1, 'Think of the owner of a building. They still need a key to open your letter box.'],
        },
      ],
      say: ['Your colleague needs to restart the test website. Say which right you give, with all three parts.', 'I give the group shop-developers the role Contributor on the resource group rg-shop-app-dev. So they can work on the test things, but they can’t touch the real shop.'],
      do: { t: 'See who has access to one of your groups. Put in the name of your own resource group.', code: 'az role assignment list --resource-group rg-shop-app-dev \\\n  --include-inherited --query "[].{who:principalName, what:roleDefinitionName, where:scope}" -o table', lang: 'bash', after: 'No account? Write three “who + what + where” sentences for your team.', done: 'you found one right that is too big, or you can say why all of them are fine.' },
      recap: ['Every right = who + what + where.', 'Small role, small place, and give it to a group.', 'Owner of the box can still get 403 on the data. That needs a data role.'],
      hi: 'हर अनुमति के तीन हिस्से होते हैं: किसे, क्या, और कहाँ। छोटा रोल, छोटी जगह, और हमेशा ग्रुप को दें। Owner होने पर भी डेटा पढ़ने के लिए अलग डेटा रोल चाहिए, नहीं तो 403 मिलता है।',
    },

    // ───────────── Run the shop ─────────────
    {
      id: 'az-compute', mins: 7, title: 'Where should your code run?',
      story: '<p>The shop’s website is ready. Azure offers Virtual Machines, App Service, Container Apps, AKS and Functions.</p><p>A friend says: <q>Take Kubernetes, all the big companies use it!</q></p>',
      guess: ['One developer, one website. What is a good choice?', ['Kubernetes, like the big companies', 'The option where Azure does most of the work', 'A virtual machine, because you can control everything on it'], 1, 'Each thing you manage yourself costs time. One developer has little of it.'],
      steps: [
        {
          h: 'A ladder: less work or more control',
          t: 'At the bottom you control everything, and you do everything. At the top Azure does nearly everything.',
          see: { type: 'table', head: ['Service', 'You bring', 'Good for'], rows: [['<b>Functions</b>', 'one small function', 'a short job when something happens'], ['<b>App Service</b>', 'your web code', 'websites and APIs'], ['<b>Container Apps</b>', 'a {{container}}', 'apps in containers, without managing servers'], ['<b>AKS</b>', 'containers + a Kubernetes team', 'many services with special needs'], ['<b>Virtual machine</b>', 'everything, also the updates', 'old software that needs its own server']] },
          q: ['Which one gives you the most work?', ['Functions', 'App Service, because you must bring your own code', 'A virtual machine'], 2, 'You also take care of the operating system, its updates and its security.'],
        },
        {
          h: 'Choose for the shop',
          t: 'Start at the top of the ladder and go down only if you must.',
          see: { type: 'sort', bins: ['Functions', 'App Service', 'Virtual machine'], items: [
            ['The shop’s website, normal web code', 1, 'You bring the code, Azure runs it.'],
            ['Make a small picture each time someone uploads a photo', 0, 'A short job that starts when something happens. It costs almost nothing while nobody uploads.'],
            ['An accounting program from 2009 that needs Windows', 2, 'It needs its own Windows. There is no easy way around it.'],
          ] },
          q: ['When do you go down to a virtual machine?', ['When the software can’t run on the easier services', 'When you want to look professional', 'When the app has many visitors'], 0, 'It is a good tool when you need it. It is just more work.'],
        },
        {
          h: 'And Kubernetes?',
          t: 'AKS is Kubernetes on Azure. It is strong, but someone must learn it and take care of it. With one website and one developer, it is too much. If you have containers and want an easy start, use <b>Container Apps</b>.',
          see: { type: 'play', id: 'compute-picker', try: 'answer the questions for one of your own apps.' },
          q: ['You have two containers and no Kubernetes knowledge. What do you use?', ['AKS', 'Container Apps', 'Two virtual machines'], 1, 'It runs your containers and adds more copies when needed. You see no cluster.'],
        },
      ],
      say: ['Your friend says “take Kubernetes”. Give a friendly answer.', 'Kubernetes is great for many services and a team that knows it. We have one website and one developer. App Service runs our code, and Azure does the updates. We can change later if we need to.'],
      do: { t: 'Write down two apps from your work. For each one: which service would you choose, and what is the reason in one sentence?', done: 'your reason is about work or needs, not about fashion.' },
      recap: ['More control means more work for you.', 'Start with the easiest service that fits.', 'Website → App Service. Container → Container Apps. Small job → Functions.'],
      hi: 'जितना ज़्यादा नियंत्रण, उतना ज़्यादा काम। सबसे आसान सेवा से शुरू करें: वेबसाइट के लिए App Service, कंटेनर के लिए Container Apps, छोटे काम के लिए Functions। VM तभी, जब और कोई रास्ता न हो।',
    },

    {
      id: 'az-appservice', mins: 8, title: 'Put the website online',
      story: '<p>You choose App Service for the lamp shop. In the Portal you must create two things: a <b>plan</b> and a <b>web app</b>.</p><p>You make a new plan for every small test app. At the end of the month you have seven plans on the bill.</p>',
      guess: ['What do you pay for?', ['Each visitor', 'The plan', 'Each web app'], 1, 'The plan is the rented computer. Seven plans are seven computers.'],
      steps: [
        {
          h: 'The plan is the computer, the app is the program',
          t: 'An <b>App Service plan</b> is one or more rented computers. A <b>web app</b> is your website, and it runs on a plan. Several apps can share one plan. They also share its power.',
          see: { type: 'tree', rows: [[0, '🖥️', 'Plan: asp-shop-dev', 'you pay for this'], [1, '🌐', 'app-shop-dev', 'the website'], [1, '🌐', 'app-admin-dev', 'Asha’s page for orders']] },
          q: ['You have three small test apps. What is cheapest?', ['A virtual machine for each app', 'One plan for all three', 'Three plans, each with the smallest size'], 1, 'They share one computer. For the real shop, keep a separate plan, so a test can’t slow it down.'],
        },
        {
          h: 'More visitors? Two ways to grow',
          t: ['<b>Scale up</b>: a bigger computer. <b>{{Scale out}}</b>: more computers of the same size.', 'Out is usually better. If one computer fails, the others still work. And you can remove them again at night.'],
          see: { type: 'play', id: 'autoscale', cap: 'One day in the shop', opts: { unit: 'instances' } },
          q: ['December is busy only from 6 to 10 in the evening. What fits?', ['Scale up for the whole year', 'Scale out in the evening, and back after', 'Buy a second plan and keep both running all day'], 1, 'This can work automatically from the Standard plan up. It is called autoscale.'],
        },
        {
          h: 'Settings live outside the code',
          t: 'The test shop uses the test database, the real shop uses the real one. The <b>code is the same</b>. Only the setting is different. In App Service you write it in the app settings, and your code reads it as an environment variable.',
          see: { type: 'code', lang: 'bash', c: 'az webapp config appsettings set -g rg-shop-app-dev -n app-shop-dev \\\n  --settings DATABASE_NAME=orders-test' },
          q: ['Why don’t we write the database name into the code?', ['Azure deletes such values', 'We would need different code for test and real', 'Azure can’t read code'], 1, 'Same code everywhere means: what you tested is what you ship.'],
        },
        {
          h: 'Change the version without a break',
          t: 'A <b>deployment slot</b> is a second copy of the app with its own address (from the Standard plan up). Put the new version there, open it, test it. Then <b>swap</b>: the two change places. If something is wrong, swap back.',
          see: { type: 'play', id: 'slots', cap: 'Swap, and swap back' },
          q: ['After the swap, customers see errors. What is the fastest fix?', ['Write a new version', 'Swap back', 'Restart your laptop'], 1, 'The old version is still there, warm and ready.'],
        },
      ],
      say: ['Explain “plan” and “web app” to a colleague who sees a strange bill.', 'The plan is the rented computer, and we pay for it. The web app is the program that runs on it. If we put our small test apps on one plan, we pay for one computer and not for seven.'],
      do: { t: ['Put a small app online. Go to a folder with a Node.js app and run the first command. It costs a little, so finish with the last one.'], code: 'az webapp up --name app-shop-<your-name> --resource-group rg-test-web \\\n  --runtime "NODE:22-lts" --sku B1 --location uaenorth\n\n# finish: delete everything\naz group delete --name rg-test-web', lang: 'bash', after: 'No account? Draw your apps and decide which ones could share a plan.', done: 'you opened your website in the browser, and then deleted the group.' },
      recap: ['You pay for the plan. Apps share it.', 'Scale out (more copies) is usually better than scale up.', 'Settings live outside the code. Slots let you swap, and swap back.'],
      hi: 'पैसे प्लान के लगते हैं, ऐप के नहीं; कई छोटे ऐप एक प्लान पर चल सकते हैं। सेटिंग कोड के बाहर रखें। नया वर्शन स्लॉट में जाँचें, फिर swap करें — गड़बड़ हो तो वापस swap करें।',
    },

    {
      id: 'az-vnet', mins: 8, title: 'A private network and a doorman',
      story: '<p>The shop’s database has a public address. Anyone on the internet can knock on its door.</p><p>In the log you see 4,000 failed sign-ins last night, from all over the world.</p>',
      guess: ['Who really needs to reach the database?', ['Everyone, with a password', 'Only the shop’s website', 'Nobody'], 1, 'If only the website needs it, only the website should see the door.'],
      steps: [
        {
          h: 'Your own network inside Azure',
          t: 'A {{virtual network}} is your private area. You cut it into parts, called {{subnet|subnets}}: one for the web servers, one for the data. Then you can treat each part differently.',
          see: { type: 'tree', rows: [[0, '🏘️', 'Virtual network: 10.0.0.0/16', 'the whole area'], [1, '🛣️', 'Subnet web: 10.0.1.0/24', 'the website'], [1, '🛣️', 'Subnet data: 10.0.3.0/24', 'the database']] },
          q: ['Why do we put the database in its own subnet?', ['It is faster there', 'We can give it stricter rules', 'Databases don’t like websites'], 1, 'Different doors, different rules.'],
        },
        {
          h: 'The doorman reads a list',
          t: ['An {{NSG}} is the doorman. It has a list of rules with numbers. It reads from the <b>smallest number</b> and stops at the <b>first rule that fits</b>. The rest is not read.'],
          see: { type: 'table', cap: 'Rules for the data subnet', head: ['Number', 'From', '{{Port}}', 'Answer'], rows: [['100', 'subnet web', '1433 (SQL)', '✅ allow'], ['200', 'everyone', 'all', '⛔ deny']] },
          q: ['Rule 100 allows port 443. Rule 200 denies port 443. Someone comes to port 443. What happens?', ['Denied, because “no” is stronger', 'Allowed, because rule 100 fits first', 'Denied, because the last rule in the list decides'], 1, 'The first match wins. The order is everything.'],
        },
        {
          h: 'Play doorman',
          t: 'Send some traffic and look which rule answers.',
          see: { type: 'play', from: 'az-vnet', try: 'send traffic from different places to different ports. Then switch on the deny rule.' },
          q: ['You add an allow rule with number 4000, but it doesn’t work. What is the usual reason?', ['Azure is slow today', 'A deny rule with a smaller number fits first', 'The rule needs a day to start'], 1, 'Look at the rules above it, not at your new rule.'],
        },
        {
          h: 'Many Azure databases live outside your network',
          t: ['Services like Azure SQL don’t sit in your subnet. For them you create a <b>private endpoint</b>: a private address for the database inside your network. Then you switch the public address off. Now nobody on the internet can even knock.', 'App Service is similar. It joins your network with a setting called <b>VNet integration</b>, and then it can reach that private address.'],
          q: ['After this, a stranger tries the database’s old public address. What do they get?', ['A sign-in page', 'No connection', 'The customer list'], 1, 'No door, no knocking, and no 4,000 failed sign-ins.'],
        },
      ],
      say: ['Explain to Asha how the shop’s database is protected now.', 'The database has only a private address inside our network. Only the website can reach it. A doorman checks a list of rules, and everyone else is refused.'],
      do: { t: 'On paper: write the rules for the <b>web</b> subnet. Customers come to port 443. Nobody from the internet may use port 22 (remote access). Give each rule a number.', code: '# One possible answer\n# 100  from Internet  port 443  allow\n# 200  from Internet  all ports deny', lang: 'bash', done: 'you can test each rule in your head, from the smallest number up.' },
      recap: ['A virtual network is your private area, with subnets as its parts.', 'An NSG reads from the smallest number. The first match wins.', 'Give databases a private endpoint and switch the public address off.'],
      hi: 'VNet आपका निजी इलाका है और सबनेट उसके हिस्से। NSG छोटे नंबर से नियम पढ़ता है, और जो नियम पहले मिले वही लागू होता है। डेटाबेस को प्राइवेट एंडपॉइंट दें और उसका पब्लिक पता बंद करें।',
    },

    {
      id: 'az-storage', mins: 7, title: 'Keep files safe and cheap',
      story: '<p>The shop saves product photos and invoices in Azure Storage. You choose the cheapest option.</p><p>One night there is a fire in one datacenter. All invoices of the year are gone.</p>',
      guess: ['What did the cheapest option mean?', ['Fewer copies, all in one place', 'The same safety, but with slower downloads', 'Smaller files only'], 0, 'Azure always makes copies. You choose how far apart they are.'],
      steps: [
        {
          h: 'How far apart are the copies?',
          t: 'More distance means more safety, and a higher price. This is called {{redundancy}}.',
          see: { type: 'table', head: ['Option', 'Copies are in', 'Survives'], rows: [['<b>LRS</b>', 'one datacenter', 'a broken disk'], ['<b>ZRS</b>', 'three zones', 'a fire in one building'], ['<b>GRS</b>', 'one datacenter + a second region', 'a disaster in one region'], ['<b>GZRS</b>', 'three zones + a second region', 'both']] },
          q: ['The shop wants to survive a fire in one building. What is enough?', ['LRS', 'ZRS', 'Nothing helps'], 1, 'With ZRS the other two zones still have the invoices.'],
        },
        {
          h: 'Copies are not a backup',
          t: 'If Asha deletes a file by mistake, it is deleted in <b>all</b> copies. For this you switch on <b>soft delete</b>: deleted files stay in a hidden bin, for example for 14 days.',
          see: { type: 'play', from: 'az-storage', cap: 'Choose an option, then start a disaster' },
          q: ['Someone deletes all photos by mistake. You have GZRS but no soft delete. Can you get them back?', ['Yes, if you hurry', 'No, the copies are deleted too', 'Yes, GZRS keeps an old copy in the second region for some days'], 1, 'Copies help when hardware breaks. Soft delete helps when people make mistakes. You need both.'],
        },
        {
          h: 'Old files can be cheaper',
          t: 'Product photos are opened all day. Invoices from 2022 almost never. Choose a cheaper level for them: <b>Hot</b> for every day, <b>Cool</b> and <b>Cold</b> for rare use, <b>Archive</b> for almost never. From Archive it takes hours to get a file back.',
          see: { type: 'sort', bins: ['Hot', 'Cool', 'Archive'], items: [
            ['Product photos on the website', 0, 'Opened all day.'],
            ['Last month’s reports, opened once or twice', 1, 'Cheaper to keep, and still there at once.'],
            ['Invoices from 2016, kept only because of the law', 2, 'Very cheap to keep. Waiting some hours is fine.'],
          ] },
          q: ['The tax office wants a file from Archive in five minutes. What is the problem?', ['Files in Archive are deleted after 180 days', 'It takes hours to bring it back', 'It costs a million'], 1, 'So use Archive only for files that can wait.'],
        },
      ],
      say: ['Explain why copies in two regions don’t protect against a wrong click.', 'The copies always have the same content. If I delete a file, it is deleted everywhere. For mistakes we need soft delete, which keeps deleted files for some days.'],
      do: { t: 'Check one storage account you can see. Which option does it use? The command only reads.', code: 'az storage account list --query "[].{name:name, copies:sku.name, level:accessTier}" -o table', lang: 'bash', after: 'No account? Decide for three kinds of files at your work: LRS, ZRS or GRS, and Hot, Cool or Archive.', done: 'you can say which disaster each account would survive.' },
      recap: ['LRS = one building. ZRS = three zones. GRS = a second region.', 'Copies don’t help against a wrong click. Switch on soft delete.', 'Rarely used files belong in a cheaper level.'],
      hi: 'LRS = एक इमारत, ZRS = तीन ज़ोन, GRS = दूसरा रीजन। कॉपी गलती से मिटाने पर नहीं बचातीं — उसके लिए soft delete चालू करें। कम इस्तेमाल होने वाली फ़ाइलें सस्ते लेवल में रखें।',
    },

    {
      id: 'az-keyvault', mins: 7, title: 'A safe for your secrets',
      story: '<p>The shop uses a payment company. They give you one secret key. The developer sends it in a chat: <q>Please add it to the website.</q></p><p>Now the key is in a chat, in an email and in a settings file. Six people have seen it.</p>',
      guess: ['A managed identity needs no password. Why do we have a secret here at all?', ['The payment company is not part of Azure', 'Managed identities don’t work for websites', 'Payments are always unsafe'], 0, 'A managed identity works with Azure services. An outside company still gives you a key.'],
      steps: [
        {
          h: 'One safe, and nobody copies the key',
          t: '<b>Azure Key Vault</b> is a safe for each {{secret}}. The website gets the key from the safe when it needs it. In your code and settings there is only a pointer: <q>look in the safe</q>.',
          see: { type: 'two', a: { h: 'Before', tone: 'bad', items: ['key in a chat', 'key in a settings file', 'nobody knows who has it'] }, b: { h: 'With Key Vault', tone: 'good', items: ['key only in the safe', 'settings contain a pointer', 'the log can show who opened it'] } },
          q: ['A developer reads the settings of the website. What do they see?', ['The payment key, because the website needs it to work', 'A pointer to the safe', 'Nothing at all'], 1, 'The pointer is useless without the right to open the safe.'],
        },
        {
          h: 'How does the website open the safe?',
          t: 'With its {{managed identity}}, which you know already. You give it one small role: <i>Key Vault Secrets User</i>. It can read secrets, but not change them.',
          see: { type: 'trace', rows: [['app', 'I need <code>PaymentApiKey</code>. Here is my ticket.'], ['azure', 'Ticket is real. Role: Key Vault Secrets User. OK.'], ['app', 'Thanks. Now I can call the payment company.', 'good']] },
          q: ['The website gets “403 forbidden” from Key Vault. What do you check first?', ['Is the payment key long enough?', 'Does its identity have the right role on this vault?', 'The length of the key'], 1, '403 means: I know who you are, but you may not do this.'],
        },
        {
          h: 'The setting with the pointer',
          t: 'In App Service you write this instead of the real key. Azure gets the value for you:',
          see: { type: 'code', lang: 'bash', c: 'az webapp config appsettings set -g rg-shop-app-dev -n app-shop-dev --settings \\\n  "PAYMENT_API_KEY=@Microsoft.KeyVault(VaultName=kv-shop-dev;SecretName=PaymentApiKey)"' },
          q: ['The key was in a chat. Is it safe now that it is also in the vault?', ['Yes, the vault protects it', 'No. Ask for a new key and put only the new one in the vault', 'Yes, if everybody deletes the message'], 1, 'A key that people have seen is not a secret any more. Change it.'],
        },
      ],
      say: ['A colleague wants to send you a key by chat. What do you say?', 'Please don’t send it in the chat. Put it into our Key Vault. The website reads it from there with its own identity, and nobody has to copy it.'],
      do: { t: 'Look in one of your projects for a key or a password: in settings files, in pipelines, in the wiki. Write down where it is, and who can see it.', done: 'you have a list of secrets that should move to a vault, with the most dangerous one on top.' },
      recap: ['First choice: no secret at all (managed identity).', 'If you need one: keep it only in Key Vault, with a pointer in the settings.', 'A secret that was in a chat is burned. Get a new one.'],
      hi: 'सबसे अच्छा है कि सीक्रेट हो ही नहीं (मैनेज्ड आइडेंटिटी)। ज़रूरी हो, तो सिर्फ़ Key Vault में रखें और सेटिंग में उसका पता लिखें। जो की चैट में आ गई, वह अब गुप्त नहीं — नई की लें।',
    },

    // ───────────── Ship and watch ─────────────
    {
      id: 'az-yaml-pipeline', mins: 8, title: 'Ship code with a pipeline',
      story: '<p>Each new version of the shop goes like this: you build it on your laptop, copy the files, and restart the website. It takes an hour.</p><p>Last Friday you forgot to run the tests. The shop was broken all weekend.</p>',
      guess: ['What is the best way to never forget the tests?', ['Write a longer checklist and put it on the wall', 'Let a computer do the steps each time', 'Don’t ship on Fridays'], 1, 'A computer doesn’t get tired and doesn’t forget a step.'],
      steps: [
        {
          h: 'A pipeline is your checklist as a file',
          t: 'You write the steps in a file, next to your code. When you push code, the {{pipeline}} starts by itself and does the steps.',
          see: { type: 'order', cap: 'Put the pipeline in order', items: ['You push code to <code>main</code>', 'The pipeline builds the app and runs the tests', 'The finished package is saved', 'The package goes to the test website', 'A person says yes', 'The same package goes to the real shop'] },
          q: ['The tests fail. What happens?', ['The package goes to the shop, with a warning', 'The pipeline stops, and the shop doesn’t change', 'The pipeline goes on and sends you an email about the tests'], 1, 'This is the whole point: bad code never reaches the customers.'],
        },
        {
          h: 'Build once, use it everywhere',
          t: 'The build makes one finished package, the {{artifact}}. The <b>same</b> package goes to test and then to the real shop. Don’t build again for the real shop. A new build could be a little different from what you tested.',
          q: ['Why do we not build a second time for the real shop?', ['It is too expensive', 'We want to ship exactly what we tested', 'A second build takes too long'], 1, 'If you build again, you ship something that nobody tested.'],
        },
        {
          h: 'Read the file',
          t: 'This is Azure Pipelines, a little shortened. Don’t learn the words by heart. Just find the parts you already know.',
          see: { type: 'code', lang: 'yaml', c: 'trigger:\n  branches:\n    include: [main]\n\nstages:\n- stage: Build\n  jobs:\n  - job: build\n    steps:\n    - script: npm ci && npm test\n    - publish: app.zip\n      artifact: drop\n\n- stage: Prod\n  dependsOn: Build\n  jobs:\n  - deployment: deploy_prod\n    environment: prod', notes: [['trigger', 'when it starts: a push to <code>main</code>'], ['stage', 'a big step: Build, then Prod'], ['publish … artifact', 'saves the finished package'], ['environment: prod', 'the place where you set “a person must say yes”']] },
          q: ['Where do you set that a person must approve?', ['In the trigger part of the file', 'On the environment <code>prod</code>', 'In the test code, right after the last test'], 1, 'You set it on the environment in Azure DevOps, not in this file.'],
        },
      ],
      say: ['Your boss asks why you need two days to build a pipeline. Answer in three sentences.', 'Today each release takes an hour, and we can forget a step. The pipeline does all the steps each time and stops if a test fails. The same package that we tested goes to the shop, after one person says yes.'],
      do: { t: 'Write down every step you do by hand when you release something. Then mark the steps a computer could do.', done: 'only one step is left for a person: to say yes.' },
      recap: ['A pipeline is your release checklist as a file in Git.', 'If a test fails, it stops, and customers see nothing.', 'Build once. Ship the same package to test and to the real shop.'],
      hi: 'पाइपलाइन आपकी रिलीज़ चेकलिस्ट है, जिसे कंप्यूटर हर बार पूरा करता है। टेस्ट फ़ेल हो तो वह रुक जाती है। एक ही बार बिल्ड करें और वही पैकेज टेस्ट और असली दुकान, दोनों में भेजें।',
    },

    {
      id: 'az-iac', mins: 7, title: 'Write your servers as code',
      story: '<p>You clicked for two days in the Portal until the test shop worked. Now you need the same thing for the real shop.</p><p>Which boxes did you tick? Nobody knows any more.</p>',
      guess: ['What would help you now?', ['A screenshot of each page', 'A file that describes everything', 'A colleague who watches you while you click'], 1, 'A file can be read, checked, and used again.'],
      steps: [
        {
          h: 'You describe what you want',
          t: 'You write a file that says: <q>There is one plan and one web app.</q> Azure reads it and builds exactly this. The idea is called <b>Infrastructure as Code</b>. Microsoft’s language for it is <b>Bicep</b>.',
          see: { type: 'code', lang: 'bicep', c: 'param env string = \'dev\'\n\nresource plan \'Microsoft.Web/serverfarms@2023-12-01\' = {\n  name: \'asp-shop-${env}\'\n  location: resourceGroup().location\n  kind: \'linux\'\n  sku: { name: env == \'prod\' ? \'P0v3\' : \'B1\' }\n  properties: { reserved: true }\n}', notes: [['param env', 'an input: <code>dev</code> or <code>prod</code>'], ['sku', 'a strong computer for the real shop, a small one for tests'], ['reserved: true', 'needed for Linux']] },
          q: ['How do you create the real shop now?', ['Click again, but slowly', 'Use the same file with <code>env = prod</code>', 'Copy all resources from the test group in the Portal'], 1, 'One file, two shops, no forgotten box.'],
        },
        {
          h: 'You describe the result, not the steps',
          t: 'You don’t write “create a web app”. You write “there <b>is</b> a web app”. If it already exists, Azure changes only what is different. So you can run the same file ten times, and nothing is created twice.',
          q: ['You run the same file a second time and changed nothing. What happens?', ['You get a second web app', 'Nothing changes', 'Everything is deleted'], 1, 'The file and the real world already agree.'],
        },
        {
          h: 'Look before you change',
          t: 'Before you use the file, ask Azure: <q>What would you change?</q> The command is <code>what-if</code>. Read it like a shopping list. Look at the deleted things very carefully.',
          see: { type: 'code', lang: 'bash', c: '# only shows the plan, changes nothing\naz deployment group what-if -g rg-shop-app-dev --template-file main.bicep\n\n# really does it\naz deployment group create  -g rg-shop-app-dev --template-file main.bicep' },
          q: ['<code>what-if</code> shows that the database will be replaced. What do you do?', ['Go on, Azure knows best', 'Stop and find out why', 'Run it at night'], 1, 'Replaced can mean: the old one with its data is gone. This is why you look first.'],
        },
        {
          h: 'And Terraform?',
          t: '<b>Terraform</b> has the same idea, but it also works with other clouds. It keeps its own list of what it built, the <i>state file</i>. Only Azure? Bicep is the easy start. Several clouds, or your company already uses it? Terraform.',
          see: { type: 'play', from: 'az-iac', cap: 'From the file to real resources' },
          q: ['Your company uses Azure and AWS. What fits better?', ['Bicep', 'Terraform', 'Clicking in both portals'], 1, 'Bicep only speaks Azure.'],
        },
      ],
      say: ['A colleague changes the real shop by hand in the Portal. Explain why this is a problem.', 'Our file describes the shop. If you change it by hand, the file and the real shop are different. The next time we use the file, your change is lost. Please change the file, so everybody can see it.'],
      do: { t: 'Get a Bicep file from something that already exists. This is a good way to learn it. The command only reads.', code: 'az group export --name rg-shop-app-dev > group.json\naz bicep decompile --file group.json      # makes group.bicep', lang: 'bash', after: 'The result is not beautiful, but you will find your resources in it. No account? Read the file above again and write the second resource, the web app, in normal words.', done: 'you found one resource in the file and can explain three of its lines.' },
      recap: ['Describe the result in a file and keep it in Git.', 'Same file for test and real, with different inputs.', 'Always run <code>what-if</code> first, and look for deleted things.'],
      hi: 'सर्वर को क्लिक से नहीं, फ़ाइल से बनाएँ और फ़ाइल को Git में रखें। वही फ़ाइल टेस्ट और असली दुकान, दोनों के लिए काम करती है। बदलने से पहले हमेशा what-if चलाकर देखें कि क्या मिटने वाला है।',
    },

    {
      id: 'az-monitor', mins: 8, title: 'Know it before the customers do',
      story: '<p>On Sunday a customer writes on Facebook: <q>Your shop has been broken since yesterday!</q></p><p>You didn’t know. You open the website, and it looks fine. Only the payment page is broken.</p>',
      guess: ['How should you have learned about this?', ['From the first customer who calls the support team', 'From an automatic message to your phone', 'By opening the website every hour'], 1, 'Azure can watch the shop all day and write to you when something is wrong.'],
      steps: [
        {
          h: 'Numbers and stories',
          t: 'Azure Monitor collects two kinds of data. {{Metric|Metrics}} are numbers over time. They tell you <b>that</b> something is wrong. {{Log|Logs}} are detailed notes. They tell you <b>why</b>.',
          see: { type: 'table', head: ['', 'Metrics', 'Logs'], rows: [['Example', '“12% of requests fail”', '“Payment failed: key has expired”'], ['Use it for', 'graphs and quick alerts', 'finding the reason'], ['Question', 'Is it broken?', 'Why is it broken?']] },
          q: ['The graph shows more errors since 14:00. Where do you look next?', ['In the logs from 14:00', 'In last year’s bill', 'In the source code of Azure'], 0, 'First the number shows when. Then the logs show why.'],
        },
        {
          h: 'Ask your logs a question',
          t: '<b>Application Insights</b> watches your app. You ask questions in a small language called <b>KQL</b>. Read it from top to bottom. Each line makes the list smaller or counts it.',
          see: { type: 'code', lang: 'kql', c: 'requests\n| where timestamp > ago(1h)\n| where success == false\n| summarize errors = count() by name\n| order by errors desc', notes: [['requests', 'take all visits to my app'], ['where', 'keep the last hour, and only the failed ones'], ['summarize', 'count them for each page'], ['order by', 'the worst page first']] },
          q: ['What does this question tell you?', ['Which page had the most errors in the last hour', 'How many customers bought a lamp', 'How long each page needed to load in the last hour'], 0, 'In our story it would show the payment page at the top.'],
        },
        {
          h: 'Alerts: few, and about real pain',
          t: ['An {{alert}} should mean: <b>customers have a problem, do something now</b>.', '“CPU is at 80%” is often fine. “5% of payments fail” is never fine. If you get 50 alerts a day, you will not read number 51.'],
          see: { type: 'play', id: 'alert-tune', try: 'make the alert quiet, but not blind.' },
          q: ['Which alert is best for your phone at night?', ['The CPU of one server is over 80% for one minute', 'More than 5% of payments fail for 5 minutes', 'A new user signed in'], 1, 'Customers feel it, and you can do something about it.'],
        },
      ],
      say: ['Explain the difference between metrics and logs with the payment problem.', 'The metric shows that payments fail since 14:00. That is how I know there is a problem. The logs show the reason: the payment key has expired.'],
      do: { t: 'Change the KQL question in your head, or in Application Insights: show the <b>slowest</b> pages of the last day. Help: the column is called <code>duration</code>.', code: 'requests\n| where timestamp > ago(1d)\n| summarize avg(duration) by name\n| order by avg_duration desc', lang: 'kql', done: 'you can explain each line in one short sentence.' },
      recap: ['Metrics: is it broken? Logs: why?', 'KQL goes from top to bottom: take, filter, count, sort.', 'Alert only when customers feel it and somebody can act.'],
      hi: 'मेट्रिक बताती है कि कुछ खराब है, लॉग बताते हैं कि क्यों। KQL ऊपर से नीचे पढ़ें: लो, छाँटो, गिनो, क्रम लगाओ। अलर्ट तभी भेजें जब ग्राहक को परेशानी हो और कोई कुछ कर सके।',
    },

    {
      id: 'az-cost', mins: 6, title: 'Pay less for Azure',
      story: '<p>The bill of the lamp shop is 900 dollars. The real shop costs 300.</p><p>What costs the other 600? Test machines that run all night, and disks that belong to nothing.</p>',
      guess: ['What do you do first?', ['Ask Microsoft for a discount', 'Switch off what nobody uses', 'Move to another cloud'], 1, 'The cheapest machine is the one that doesn’t run.'],
      steps: [
        {
          h: 'Find out who spends the money',
          t: 'Open <b>Cost analysis</b> in the Portal and group by resource group. Is a cost without a name? Then add <b>tags</b>: small labels like <code>owner=asha</code> or <code>env=test</code>. A cost with an owner gets smaller. A cost without an owner stays forever.',
          q: ['You find a machine for 90 dollars a month. Nobody knows it. What would have helped?', ['A tag with the owner', 'A faster machine', 'A second machine, so you can compare the two'], 0, 'Then you could simply ask that person.'],
        },
        {
          h: 'Four steps, in this order',
          t: 'Do them from top to bottom:',
          see: { type: 'table', head: ['Step', 'Example'], rows: [['1. Switch off', 'Test machines at night and at the weekend'], ['2. Make smaller', 'A machine that uses 5% of its power'], ['3. Promise', 'The real shop runs for years: a reservation for 1 or 3 years is cheaper'], ['4. Use left-over machines', 'Spot VMs are very cheap, but Azure can take them back at any time']] },
          q: ['Why do we make things smaller <b>before</b> we promise three years?', ['It is the law', 'We would promise to pay for a machine that is too big', 'A small machine gets a bigger discount'], 1, 'First the right size, then the promise.'],
        },
        {
          h: 'How much does “off at night” save?',
          t: 'A test machine is needed 10 hours a day, 5 days a week. That is 50 of 168 hours.',
          see: { type: 'bars', title: 'Hours you pay for in one week', rows: [['Always on', 168], ['Only at work', 50]], labelWidth: 100, note: 'Stop it in Azure so it is <b>deallocated</b>. If you only shut down Windows from the inside, you still pay for the machine. The disk always costs a little.' },
          q: ['You shut the machine down from inside Windows. Do you still pay for it?', ['Only for the first hour', 'Yes, until it is deallocated in Azure', 'No, Windows is not running'], 1, 'Use the Stop button in the Portal, or <code>az vm deallocate</code>.'],
        },
        {
          h: 'Play with the numbers',
          t: 'Change the hours and the price model. What helps most for a test machine? And for the real shop?',
          see: { type: 'play', id: 'cost-levers' },
        },
      ],
      say: ['Your boss asks for a plan to lower the bill. Say your first three steps.', 'First I find out who uses what, with cost analysis and tags. Then I switch off test machines at night and delete what nobody needs. After that I look for machines that are too big.'],
      do: { t: 'Look for disks that belong to no machine. You pay for them every month. The command only reads.', code: 'az disk list --query "[?diskState==\'Unattached\'].{name:name, group:resourceGroup, gb:diskSizeGb}" -o table', lang: 'bash', after: 'Before you delete one, ask the owner. No account? Write down which things at your work could be off at night.', done: 'you have a list with at least one thing to switch off, or you know there is none.' },
      recap: ['Every cost needs an owner. Use tags.', 'Order: switch off, make smaller, promise, spot.', 'Stopped is not enough. It must be <b>deallocated</b>.'],
      hi: 'पहले पता करें कि खर्च किसका है — टैग लगाएँ। फिर इसी क्रम में: बंद करें, छोटा करें, लंबा वादा (reservation) करें, spot लें। VM सिर्फ़ अंदर से बंद करने से पैसे नहीं रुकते, उसे Azure में deallocate करें।',
    },
  ]);
})(window.SD);
