# Md Safayat Hossain – Personal Portfolio

সম্পূর্ণ বিনামূল্যের, সম্পূর্ণ আপনার মালিকানাধীন ব্যক্তিগত ওয়েবসাইট।

| অংশ | কোথায় থাকে | মালিক |
|---|---|---|
| ওয়েবসাইটের কোড (এই ফোল্ডার) | আপনার GitHub অ্যাকাউন্ট → GitHub Pages (ফ্রি হোস্টিং, ফ্রি HTTPS) | আপনি |
| সব তথ্য (Master Sheet) | Google Drive → My Website → My Website – Master Database | আপনি |
| ছবি ও ডকুমেন্ট | Google Drive → My Website → 01…12 ফোল্ডার | আপনি |
| ব্যাকএন্ড (Admin Panel-এর লগইন, আপলোড) | Master Sheet-এর Apps Script (আপনার Google অ্যাকাউন্টে চলে) | আপনি |

কোনো পেইড সার্ভিস, পেইড ডোমেইন বা সাবস্ক্রিপশন নেই।

- Google Drive ফোল্ডার: https://drive.google.com/drive/folders/1GRid6p0Qj4M67PptrAdWdpKUvGQI4esf
- Master Sheet: https://docs.google.com/spreadsheets/d/10MIxH8OVVra9s03z_KrVq4ThCnirxtO8uM884FFeAZg/edit

---

## ফাইলগুলো কী

```
index.html            ← পাবলিক ওয়েবসাইট (সব পেজ)
admin.html            ← Admin Panel (এখান থেকে সব নিয়ন্ত্রণ)
config.js             ← এখানে Apps Script-এর URL বসাতে হবে
assets/css/style.css  ← ডিজাইন (রং, লেআউট)
assets/css/admin.css  ← Admin Panel-এর ডিজাইন
assets/js/core.js     ← শেয়ার করা কোড + কোন বিভাগে কোন ঘর থাকবে
assets/js/app.js      ← ওয়েবসাইটের পেজগুলো
assets/js/admin.js    ← Admin Panel
apps-script/Code.gs   ← Google Sheet-এর ব্যাকএন্ড কোড
```

---

## ধাপ ১ — ব্যাকএন্ড চালু করা (একবারই, কম্পিউটারে ১০ মিনিট)

1. কম্পিউটারের ব্রাউজারে Master Sheet খুলুন।
2. মেনু থেকে **Extensions → Apps Script**।
3. `Code.gs`-এ যা আছে সব মুছে, এই ফোল্ডারের `apps-script/Code.gs` ফাইলের পুরো লেখা পেস্ট করুন।
4. উপরের দিকে `const FIRST_PASSWORD = 'CHANGE-ME-123';` লাইনে নিজের একটি শক্ত পাসওয়ার্ড লিখুন (এটা Admin Panel-এর পাসওয়ার্ড, Google-এর নয়)। Save (💾) চাপুন।
5. উপরের ফাংশন তালিকা থেকে **setup** বেছে **▶ Run** চাপুন।
   - অনুমতি চাইবে → নিজের অ্যাকাউন্ট বেছে নিন → “Google hasn’t verified this app” এলে **Advanced → Go to … (unsafe) → Allow**। (এটা আপনার নিজের লেখা স্ক্রিপ্ট, তাই Google এভাবে দেখায়।)
6. **Deploy → New deployment** → ⚙️ থেকে **Web app** বেছে নিন →
   - Execute as: **Me**
   - Who has access: **Anyone**
   - **Deploy** → যে **Web app URL** পাবেন (শেষে `/exec`) সেটি কপি করুন।
7. এই ফোল্ডারের `config.js` খুলে `API_URL: ""` এর দুই উদ্ধৃতি চিহ্নের মাঝে URL-টি পেস্ট করুন।

> পরে কখনো `Code.gs` বদলালে: **Deploy → Manage deployments → ✏️ → Version: New version → Deploy** (URL একই থাকবে)।

## ধাপ ২ — ওয়েবসাইট লাইভ করা (GitHub Pages, ফ্রি)

1. https://github.com এ নিজের ইমেইল দিয়ে একটি ফ্রি অ্যাকাউন্ট খুলুন (যেমন username: `safayathossain`)।
2. **New repository** → নাম দিন ঠিক এভাবে: `USERNAME.github.io` (যেমন `safayathossain.github.io`) → Public → Create।
3. **Add file → Upload files** → এই ফোল্ডারের **সব ফাইল ও ফোল্ডার** টেনে ছেড়ে দিন (config.js-এ URL বসানোর পরে) → **Commit changes**।
4. ১–২ মিনিট পর আপনার ওয়েবসাইট লাইভ: **https://safayatsavoy-prog.github.io**
   (Settings → Pages-এ গিয়ে দেখতে পারবেন। Source: “Deploy from a branch”, Branch: `main` / root।)
5. Admin Panel: **https://safayatsavoy-prog.github.io/admin.html** — এই লিংক কাউকে দেবেন না (পাসওয়ার্ড ছাড়া খোলা যায় না, তবুও)।

এই লিংকটি Facebook, LinkedIn, Instagram, Job Portal এবং CV-তে ব্যবহার করুন।

---

## প্রতিদিনের ব্যবহার (সব Admin Panel থেকে, ফোন থেকেও)

**৫. নতুন ছবি আপলোড:** Admin → Gallery → “একসাথে অনেক ছবি” → অ্যালবাম দিন → ছবি বাছাই। ছবি নিজে থেকেই ছোট হয়ে Drive-এর “02. Gallery” ফোল্ডারে যায় এবং ওয়েবসাইটে দেখায়।

**৬. নতুন ব্লগ:** Admin → Blog & Writing → নতুন যোগ করুন → শিরোনাম, লেখা, কভার ছবি → Publish চালু রেখে সেভ।

**৭. নতুন চাকরির অভিজ্ঞতা:** Admin → Experience → নতুন যোগ করুন। হোম পেজের “Years Experience” এখান থেকেই নিজে নিজে হিসাব হয়।

**৮. ট্রেনিং ও সার্টিফিকেট:** Admin → Training & Skills → ধরন “Training/Certificate”। সার্টিফিকেট ফাইল দিলে “ওয়েবসাইটে সবাই দেখতে পারবে” বন্ধ রাখলে সেটি Private থাকে।

**৯. Market ও Sales Activities:** Admin → Activities → Market / Sales / Professional → নতুন যোগ করুন (তারিখ, এলাকা, বিবরণ, ছবি)।

**১০. Publish / Unpublish:** যেকোনো তালিকায় 👁 বাটন। Personal Info-তে প্রতিটি তথ্যের পাশে সুইচ। পুরো বিভাগ লুকাতে Design & Settings → “যে বিভাগগুলো লুকিয়ে রাখবেন”। (চাইলে সরাসরি Master Sheet-এর **Status** ঘরে `Published` / `Draft` লিখেও করা যায়।)

**১১. ডিজাইন পরিবর্তন:** Admin → Design & Settings থেকে রং, লোগো, ব্যাকগ্রাউন্ড ছবি, Dark/Light মোড, শিরোনাম ও SEO। বড় লেআউট পরিবর্তনের জন্য `assets/css/style.css` (রং/স্টাইল) ও `assets/js/app.js` (পেজের গঠন) — যেকোনো ওয়েব ডেভেলপার এগুলো বুঝবেন। GitHub-এ ফাইল খুলে ✏️ দিয়ে এডিট করে Commit করলেই লাইভ হয়।

**১২. Backup:** Admin → Backup → “এখনই Backup নিন” (Drive-এ Sheet-এর কপি)। অতিরিক্ত: Sheet → File → Version history; GitHub → Code → Download ZIP; Drive-এ “My Website” → Download।

---

## নিরাপত্তা

- Drive-এর “My Website” ফোল্ডার Private। শুধু ওয়েবসাইটে দেখানো ছবি/CV “Anyone with the link – Viewer” হয়।
- Private সার্টিফিকেটের লিংক ওয়েবসাইটে পাঠানোই হয় না।
- Contact ফর্মের মেসেজ শুধু Sheet-এর “Messages” ট্যাবে থাকে, কখনো পাবলিক হয় না।
- Admin পাসওয়ার্ড SHA-256 hash করে রাখা হয়; ৮ বার ভুল দিলে ১৫ মিনিট লগইন বন্ধ।
- পাসওয়ার্ড ভুলে গেলে: Apps Script-এ `FIRST_PASSWORD` নতুন করে লিখে Save → **resetPasswordToFirstPassword** Run।

## ডেমো মোড

`config.js`-এ `API_URL` খালি থাকলে সাইটটি ডেমো মোডে চলে: তথ্য শুধু সেই ব্রাউজারে থাকে, Admin পাসওয়ার্ড `demo`। আসল ব্যবহারের আগে ধাপ ১ সম্পন্ন করুন।

## সীমা (ফ্রি প্ল্যানে)

- Google Apps Script: দিনে হাজার হাজার ভিজিট সামলাতে পারে; প্রতি আপলোড সর্বোচ্চ ~40MB। বড় ভিডিও YouTube বা Drive-এ রেখে লিংক দিন।
- ছবির জায়গা আপনার Google Drive-এর ফ্রি ১৫GB-এর মধ্যে।
- GitHub Pages: ১GB সাইট, মাসে ১০০GB ব্যান্ডউইথ (এই সাইট ১MB-এরও কম)।

---

## v2 আপডেট (নতুন ফিচার)

মেনু নিজে যোগ/বদল, My Apps (মোবাইল স্ক্রিনের মতো), My Websites (ল্যাপটপ ফ্রেম), কোম্পানির Details পাতা (প্রোডাক্ট, প্রাইস লিস্ট, অফার, কাজের মুহূর্ত), Achievements টাইমলাইন, Videos, Testimonials, প্রিন্টযোগ্য CV, QR কোড, প্রোফাইল শেয়ার, বাংলা/English, ঘোষণা বার, ছবির স্লাইডশো, WhatsApp বাটন, ফুটারে তারিখ-সময়, মেসেজে ছবি/PDF, নতুন মেসেজে ইমেইল, ভিজিটর গণনা, ব্লগ লাইক, Protected আইটেম (Access Password), সাপ্তাহিক স্বয়ংক্রিয় Backup, অ্যাপের মতো ইনস্টল (PWA), SEO (sitemap/robots)।

**Apps Script আপডেট (একবার):** Master Sheet → Extensions → Apps Script → পুরো কোড মুছে নতুন `apps-script/Code.gs` পেস্ট → Save → `setup` Run → অনুমতি দিন → Deploy → Manage deployments → ✏️ → Version: New version → Deploy। লিংক একই থাকবে, পাসওয়ার্ডও আগেরটাই।
