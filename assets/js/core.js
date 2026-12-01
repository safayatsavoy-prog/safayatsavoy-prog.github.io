/* Shared code for the public website and the Admin Panel. */
(function () {
  'use strict';
  const CFG = window.SITE_CONFIG || {};
  const API = (CFG.API_URL || '').trim();
  const DEMO = !API;

  /* ───────── Content structure (matches the Master Sheet tabs) ───────── */
  const STATUS = ['Published', 'Draft', 'Protected'];
  const ACT_TYPES = ['Co-Activity', 'Dealer Meeting', 'Market Visit', 'Business Development', 'Team Activity', 'Training Session', 'Other'];
  const SECTIONS = {
    education: {
      sheet: 'Education', title: 'Education', bn: 'শিক্ষাগত যোগ্যতা', icon: 'grad', route: 'education', folder: 'education',
      titleField: 'Degree', subField: 'Institution', dateField: 'Passing Year',
      fields: [
        { k: 'Degree', label: 'ডিগ্রি / পরীক্ষা (যেমন: MBA, BBA, HSC)', req: true },
        { k: 'Institution', label: 'প্রতিষ্ঠানের নাম' },
        { k: 'Board / University', label: 'বোর্ড / বিশ্ববিদ্যালয়' },
        { k: 'Group / Major', label: 'বিভাগ / Major' },
        { k: 'Start Year', label: 'শুরুর সাল', half: true },
        { k: 'Passing Year', label: 'পাসের সাল (চলমান হলে "Running")', half: true },
        { k: 'Result', label: 'ফলাফল (CGPA / GPA / Class)' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Certificate', label: 'সার্টিফিকেট (ফাইল)', type: 'file', publicField: 'Certificate Public' },
        { k: 'Logo', label: 'প্রতিষ্ঠানের লোগো (খালি থাকলে ওয়েবসাইট থেকে নিজে আনবে)', type: 'image' },
        { k: 'Website', label: 'প্রতিষ্ঠানের ওয়েবসাইট (যেমন su.edu.bd)' }
      ]
    },
    experience: {
      sheet: 'Work Experience', title: 'Professional Experience', bn: 'চাকরির অভিজ্ঞতা ও কোম্পানি', icon: 'briefcase', route: 'experience', folder: 'experience',
      titleField: 'Designation', subField: 'Company', dateField: 'Start Date',
      fields: [
        { k: 'Designation', label: 'পদবি', req: true },
        { k: 'Company', label: 'কোম্পানির নাম', req: true },
        { k: 'Department', label: 'বিভাগ / Department', half: true },
        { k: 'Location', label: 'কর্মস্থল / Territory', half: true },
        { k: 'Start Date', label: 'যোগদানের মাস', type: 'month', half: true },
        { k: 'End Date', label: 'শেষ মাস', type: 'month', half: true },
        { k: 'Current Job', label: 'বর্তমানে এখানে কাজ করছি', type: 'yesno' },
        { k: 'Responsibilities', label: 'দায়িত্বসমূহ (প্রতিটি নতুন লাইনে)', type: 'textarea' },
        { k: 'Achievements', label: 'এই কোম্পানিতে অর্জনসমূহ (প্রতিটি নতুন লাইনে)', type: 'textarea' },
        { k: 'Company Logo', label: 'কোম্পানির লোগো (ম্যাপের উপরে সোনালি হয়ে দেখাবে; সাদা ব্যাকগ্রাউন্ডের লোগো সবচেয়ে ভালো)', type: 'image' },
        { k: 'Short Name', label: 'ছোট নাম (লোগো না থাকলে ম্যাপের উপরে এটা সোনালি অক্ষরে দেখাবে, যেমন SAVOY)' },
        { section: 'কোম্পানির Details পাতা' },
        { k: 'Company About', label: 'কোম্পানির পরিচিতি', type: 'textarea' },
        { k: 'Company Website', label: 'কোম্পানির ওয়েবসাইট (https://...)' },
        { k: 'Company Cover', label: 'কোম্পানির কভার ছবি', type: 'image' },
        { k: 'Offers & News', label: 'চলমান অফার / খবর', type: 'textarea' },
        { k: 'Price List', label: 'প্রাইস লিস্ট (PDF/ছবি)', type: 'file', forcePublic: true },
        { k: 'Price List Access', label: 'প্রাইস লিস্ট কে দেখতে পারবে', type: 'select', options: ['Public', 'Protected', 'Hidden'], hint: 'Protected = শুধু Access Password জানলে দেখা যাবে। Hidden = কেউ দেখবে না।' }
      ]
    },
    products: {
      sheet: 'Company Products', title: 'Company Products', bn: 'কোম্পানির প্রোডাক্ট', icon: 'box', folder: 'experience',
      titleField: 'Product', subField: 'Company',
      fields: [
        { k: 'Company', label: 'কোন কোম্পানির', type: 'company', req: true },
        { k: 'Product', label: 'প্রোডাক্টের নাম', req: true },
        { k: 'Category', label: 'ক্যাটাগরি', half: true },
        { k: 'Price', label: 'দাম (ঐচ্ছিক)', half: true },
        { k: 'Image', label: 'ছবি', type: 'image' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' }
      ]
    },
    training: {
      sheet: 'Training & Skills', title: 'Training & Skills', bn: 'ট্রেনিং ও দক্ষতা', icon: 'award', route: 'training', folder: 'training',
      titleField: 'Title', subField: 'Organization', dateField: 'Date',
      fields: [
        { k: 'Type', label: 'ধরন', type: 'select', options: ['Training', 'Certificate', 'Award', 'Professional Skill', 'Personal Skill'], req: true },
        { k: 'Title', label: 'নাম / শিরোনাম', req: true },
        { k: 'Organization', label: 'প্রতিষ্ঠান' },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true },
        { k: 'Duration', label: 'সময়কাল (যেমন: 3 days)', half: true },
        { k: 'Skill Level', label: 'দক্ষতার মাত্রা % (শুধু Skill-এর জন্য)', type: 'number' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Certificate', label: 'সার্টিফিকেট (ফাইল/ছবি)', type: 'file', publicField: 'Certificate Public' }
      ]
    },
    career: {
      sheet: 'Career & Job', title: 'Career & Achievements', bn: 'ক্যারিয়ার ও অর্জন', icon: 'rocket', route: 'career', folder: 'experience',
      titleField: 'Title', subField: 'Category', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Category', label: 'ধরন', type: 'select', options: ['Career Summary', 'Achievement', 'Award', 'Project', 'Responsibility'] },
        { k: 'Company', label: 'কোন কোম্পানিতে (ঐচ্ছিক)', type: 'company' },
        { k: 'Organization', label: 'প্রতিষ্ঠান (অন্য হলে)' },
        { k: 'Date', label: 'তারিখ', type: 'date' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Image', label: 'ছবি', type: 'image' }
      ]
    },
    blog: {
      sheet: 'Blog & Writing', title: 'My Blog & Writing', bn: 'ব্লগ ও লেখা', icon: 'pen', route: 'blog', folder: 'blog',
      titleField: 'Title', subField: 'Category', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Category', label: 'ক্যাটাগরি (যেমন: Life, Career, Travel)', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Tags', label: 'ট্যাগ (কমা দিয়ে আলাদা)' },
        { k: 'Excerpt', label: 'সংক্ষিপ্ত সারাংশ (২-৩ লাইন)', type: 'textarea' },
        { k: 'Content', label: 'পুরো লেখা', type: 'richtext' },
        { k: 'Cover Image', label: 'কভার ছবি', type: 'image' },
        { k: 'Featured', label: 'হোম পেজে বিশেষভাবে দেখাবে', type: 'yesno' }
      ]
    },
    gallery: {
      sheet: 'Personal Gallery', title: 'My Gallery', bn: 'গ্যালারি', icon: 'image', route: 'gallery', folder: 'gallery',
      titleField: 'Title', subField: 'Album', dateField: 'Date', bulkImage: 'Image',
      fields: [
        { k: 'Image', label: 'ছবি', type: 'image', req: true },
        { k: 'Title', label: 'শিরোনাম' },
        { k: 'Album', label: 'অ্যালবাম (যেমন: Family, Office, Friends)', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true },
        { k: 'Location', label: 'জায়গা', half: true },
        { k: 'Tags', label: 'ট্যাগ (কমা দিয়ে)', half: true },
        { k: 'Caption', label: 'ক্যাপশন', type: 'textarea' },
        { k: 'Special', label: '★ বিশেষ মুহূর্ত — সবার আগে সোনালি ফ্রেমে দেখাবে', type: 'yesno' }
      ]
    },
    videos: {
      sheet: 'Videos', title: 'Videos', bn: 'ভিডিও', icon: 'video', route: 'videos', folder: 'gallery',
      titleField: 'Title', subField: 'Category', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Video Link', label: 'ভিডিও লিংক (YouTube বা Google Drive)', req: true },
        { k: 'Category', label: 'ক্যাটাগরি (যেমন: Market Visit, Travel)', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Company', label: 'কোন কোম্পানির কাজ (ঐচ্ছিক)', type: 'company' },
        { k: 'Thumbnail', label: 'থাম্বনেইল ছবি (YouTube হলে লাগবে না)', type: 'image' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' }
      ]
    },
    travel: {
      sheet: 'Travel & Memories', title: 'Travel & Memories', bn: 'ভ্রমণ ও স্মৃতি', icon: 'plane', route: 'travel', folder: 'travel',
      titleField: 'Place', subField: 'Location', dateField: 'Date',
      fields: [
        { k: 'Place', label: 'স্থানের নাম', req: true },
        { k: 'Location', label: 'জেলা / দেশ', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true },
        { k: 'Story', label: 'ভ্রমণের গল্প ও স্মৃতি', type: 'textarea' },
        { k: 'Cover Image', label: 'কভার ছবি', type: 'image' },
        { k: 'Photos', label: 'আরও ছবি', type: 'images' },
        { k: 'Video Link', label: 'ভিডিও লিংক (YouTube বা Drive)' }
      ]
    },
    professional: {
      sheet: 'Professional Activities', title: 'Professional Activities', bn: 'পেশাগত কার্যক্রম', icon: 'users', route: 'activities', folder: 'professional',
      titleField: 'Title', subField: 'Activity Type', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Activity Type', label: 'ধরন', type: 'select', options: ACT_TYPES },
        { k: 'Company', label: 'কোন কোম্পানির কাজ', type: 'company' },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Location', label: 'স্থান', half: true },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Images', label: 'ছবি', type: 'images' }
      ,
        { k: 'Featured', label: '★ সবার আগে দেখাবে (হোম পেজেও)', type: 'yesno' }
      ]
    },
    market: {
      sheet: 'Market Activities', title: 'Market Activities', bn: 'মার্কেট কার্যক্রম', icon: 'store', route: 'activities', folder: 'market',
      titleField: 'Title', subField: 'Market / Area', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Company', label: 'কোন কোম্পানির কাজ', type: 'company' },
        { k: 'Market / Area', label: 'মার্কেট / এলাকা', half: true },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Images', label: 'ছবি', type: 'images' }
      ,
        { k: 'Featured', label: '★ সবার আগে দেখাবে (হোম পেজেও)', type: 'yesno' }
      ]
    },
    sales: {
      sheet: 'Sales Activities', title: 'Sales Activities', bn: 'সেলস কার্যক্রম', icon: 'trend', route: 'activities', folder: 'sales',
      titleField: 'Title', subField: 'Activity Type', dateField: 'Date',
      fields: [
        { k: 'Title', label: 'শিরোনাম', req: true },
        { k: 'Activity Type', label: 'ধরন', type: 'select', options: ['Sales Campaign', 'Target Achievement', 'Product Launch', 'Dealer Program', 'Promotion', 'Other',
        { k: 'Featured', label: '★ সবার আগে দেখাবে (হোম পেজেও)', type: 'yesno' }
      ] },
        { k: 'Company', label: 'কোন কোম্পানির কাজ', type: 'company' },
        { k: 'Date', label: 'তারিখ', type: 'date', half: true, def: 'today' },
        { k: 'Area', label: 'এলাকা', half: true },
        { k: 'Result', label: 'ফলাফল / অর্জন' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' },
        { k: 'Images', label: 'ছবি', type: 'images' }
      ]
    },
    apps: {
      sheet: 'My Apps', title: 'My Apps', bn: 'আমার বানানো অ্যাপ', icon: 'apps', route: 'apps', folder: 'assets',
      titleField: 'Name', subField: 'Category', dateField: 'Created Date',
      fields: [
        { k: 'Name', label: 'অ্যাপের নাম', req: true },
        { k: 'App Link', label: 'অ্যাপের লিংক (https://...)', req: true },
        { k: 'Logo', label: 'লোগো (চৌকো ছবি)', type: 'image' },
        { k: 'Icon Color', label: 'লোগো না থাকলে আইকনের রং', type: 'color', def: '#663ab8' },
        { k: 'Category', label: 'ক্যাটাগরি (যেমন: Most Used, Territory, Personal)', half: true },
        { k: 'Platform', label: 'প্ল্যাটফর্ম', half: true },
        { k: 'Access', label: 'ব্যবহার', type: 'select', options: ['Open for all', 'Login required'] },
        { k: 'Description', label: 'অ্যাপটি কী কাজে লাগে', type: 'textarea' },
        { k: 'Screenshots', label: 'স্ক্রিনশট', type: 'images' },
        { k: 'Created Date', label: 'তৈরির তারিখ', type: 'date', half: true },
        { k: 'Featured', label: 'হোম পেজের চলমান সারিতে আগে দেখাবে', type: 'yesno', half: true }
      ]
    },
    websites: {
      sheet: 'My Websites', title: 'My Websites', bn: 'আমার ওয়েবসাইট', icon: 'monitor', route: 'websites', folder: 'assets',
      titleField: 'Name', subField: 'URL',
      fields: [
        { k: 'Name', label: 'ওয়েবসাইটের নাম', req: true },
        { k: 'URL', label: 'লিংক (https://...)', req: true },
        { k: 'Category', label: 'ক্যাটাগরি' },
        { k: 'Preview Image', label: 'প্রিভিউ ছবি (স্ক্রিনশট)', type: 'image' },
        { k: 'Logo', label: 'লোগো', type: 'image' },
        { k: 'Description', label: 'বিবরণ', type: 'textarea' }
      ]
    },
    testimonials: {
      sheet: 'Testimonials', title: 'Testimonials', bn: 'অন্যদের মতামত', icon: 'quote', folder: 'assets',
      titleField: 'Name', subField: 'Organization', dateField: 'Date',
      fields: [
        { k: 'Name', label: 'যিনি বলেছেন তাঁর নাম', req: true },
        { k: 'Designation', label: 'পদবি', half: true },
        { k: 'Organization', label: 'প্রতিষ্ঠান', half: true },
        { k: 'Quote', label: 'তিনি যা বলেছেন (হুবহু, অনুমতি নিয়ে)', type: 'textarea', req: true },
        { k: 'Photo', label: 'ছবি (অনুমতি থাকলে)', type: 'image' },
        { k: 'Date', label: 'তারিখ', type: 'date' }
      ]
    },
    social: {
      sheet: 'Social Media Links', title: 'Social Media Links', bn: 'সোশ্যাল মিডিয়া লিংক', icon: 'globe', folder: 'assets',
      titleField: 'Platform', subField: 'URL',
      fields: [
        { k: 'Platform', label: 'প্ল্যাটফর্ম', type: 'select', options: ['Facebook', 'LinkedIn', 'Instagram', 'YouTube', 'X (Twitter)', 'WhatsApp', 'TikTok', 'GitHub', 'Email', 'Website', 'Other'], req: true },
        { k: 'URL', label: 'লিংক (https://...)', req: true }
      ]
    }
  };

  const PERSONAL_FIELDS = [
    { k: 'Full Name', label: 'পূর্ণ নাম', def: 'Md Safayat Hossain' },
    { k: 'Greeting', label: 'নামের আগে লেখা (Hello, I\'m)' },
    { k: 'Designation', label: 'পদবি' },
    { k: 'Company', label: 'প্রতিষ্ঠান' },
    { k: 'Territory', label: 'Territory / কর্মএলাকা' },
    { k: 'Location', label: 'অবস্থান' },
    { k: 'Hero Tagline', label: 'হোম পেজের ছোট উক্তি', type: 'textarea' },
    { k: 'Short Intro', label: 'সংক্ষিপ্ত পরিচিতি (হোম পেজ)', type: 'textarea' },
    { k: 'About Me', label: 'বিস্তারিত পরিচিতি (About পেজ)', type: 'richtext' },
    { k: 'Goals & Future Plans', label: 'লক্ষ্য ও ভবিষ্যৎ পরিকল্পনা', type: 'textarea' },
    { k: 'Thoughts & Interests', label: 'চিন্তাভাবনা ও আগ্রহ', type: 'textarea' },
    { k: 'Email', label: 'ইমেইল' },
    { k: 'Phone', label: 'ব্যক্তিগত ফোন নম্বর' },
    { k: 'Phone 2', label: 'আরেকটি ব্যক্তিগত নম্বর (ঐচ্ছিক)' },
    { k: 'Phone 3', label: 'আরেকটি ব্যক্তিগত নম্বর (ঐচ্ছিক)' },
    { k: 'Office Phone', label: 'অফিসিয়াল নম্বর (বর্তমান চাকরির — চাকরি বদলালে বদলাবেন)' },
    { k: 'WhatsApp', label: 'WhatsApp নম্বর (যেমন 8801XXXXXXXXX)' },
    { k: 'Address', label: 'ঠিকানা' },
    { k: 'Experience Years', label: 'মোট অভিজ্ঞতা (হোম পেজের সংখ্যা, যেমন 10+)' },
    { k: 'Profile Photo', label: 'প্রধান প্রোফাইল ছবি (হোম পেজ)', type: 'image', folder: 'profile' },
    { k: 'About Photo', label: 'About পেজের ছবি', type: 'image', folder: 'profile' },
    { k: 'CV File', label: 'CV (PDF)', type: 'file', folder: 'documents', forcePublic: true },
    { k: 'Hero Script Line', label: 'হোম পেজের হাতের লেখা স্টাইলের লাইন' },
    { k: 'Signature Text', label: 'About অংশের নিচের ছোট লাইন' }
  ];

  const SETTINGS_FIELDS = [
    { section: 'সাধারণ' },
    { k: 'Site Title', label: 'ওয়েবসাইটের শিরোনাম (ব্রাউজার ও Google-এ)' },
    { k: 'Meta Description', label: 'Google-এ দেখানোর বিবরণ (SEO)', type: 'textarea' },
    { k: 'Site URL', label: 'ওয়েবসাইটের ঠিকানা (QR কোড ও শেয়ারের জন্য)' },
    { k: 'Default Language', label: 'শুরুতে কোন ভাষা', type: 'select', options: ['en', 'bn'] },
    { section: 'শুরুর অ্যানিমেশন ও স্বাগতম স্ক্রিন' },
    { k: 'Show Loading Animation', label: 'সাইট খোলার সময় লোগো অ্যানিমেশন', type: 'yesno' },
    { k: 'Loading Logo Text', label: 'অ্যানিমেশনের বড় লেখা (যেমন SH)' },
    { k: 'Loading Subtitle', label: 'অ্যানিমেশনের নিচের ছোট লেখা' },
    { k: 'Show Welcome Screen', label: 'স্বাগতম স্ক্রিন দেখাবে (প্রতিবার নতুন করে খুললে একবার)', type: 'yesno' },
    { k: 'Welcome Title', label: 'স্বাগতম স্ক্রিনের বড় লাইন' },
    { k: 'Welcome Message', label: 'স্বাগতম বার্তা', type: 'textarea' },
    { k: 'Welcome Photo', label: 'স্বাগতম স্ক্রিনের ছবি (খালি = প্রোফাইল ছবি)', type: 'image', folder: 'profile' },
    { k: 'Welcome Seconds', label: 'কত সেকেন্ড থাকবে', type: 'number' },
    { section: 'লোগো ও রং' },
    { k: 'Header Clock', label: 'উপরে লোগোর জায়গায় তারিখ ও সময় (বাংলা/ইংরেজি, ১২/২৪ ঘণ্টা পালা করে)', type: 'yesno' },
    { k: 'Show Weather', label: 'ঘড়ির উপরে আবহাওয়া (বৃষ্টির চিহ্নসহ)', type: 'yesno' },
    { k: 'Weather Auto Location', label: 'যে যেখান থেকে খুলবে, সেখানকার আবহাওয়া দেখাবে', type: 'yesno' },
    { k: 'Weather Place', label: 'জায়গা বোঝা না গেলে যেখানকার দেখাবে', half: true },
    { k: 'Weather Latitude', label: 'Latitude (যেমন 23.59)', half: true },
    { k: 'Weather Longitude', label: 'Longitude (যেমন 90.14)', half: true },
    { k: 'Logo Text', label: 'লোগোর লেখা' },
    { k: 'Logo Subtitle', label: 'লোগোর নিচের লেখা' },
    { k: 'Logo Image', label: 'লোগো ছবি (ঐচ্ছিক)', type: 'image', folder: 'assets' },
    { k: 'Primary Color', label: 'প্রধান রং (Navy)', type: 'color', def: '#0B1F4B' },
    { k: 'Accent Color', label: 'হাইলাইট রং (Gold)', type: 'color', def: '#F5B301' },
    { k: 'Default Theme', label: 'ডিফল্ট মোড', type: 'select', options: ['dark', 'light'] },
    { section: 'হোম পেজ' },
    { k: 'Hero Tall Photo', label: 'হোম পেজের প্রথম বড় (লম্বা) ছবি — খালি থাকলে প্রোফাইল ছবি', type: 'image', folder: 'profile' },
    { k: 'Hero Cutout', label: 'বড় ছবির ব্যাকগ্রাউন্ড-ছাড়া রূপ (PNG) — বড় ছবি বদলালে নিজে থেকে তৈরি হয়', type: 'image', folder: 'profile' },
    { k: 'Hero Big Word', label: 'ম্যাপের উপরের লেখা (যেমন Bangladesh)' },
    { k: 'Show Map', label: 'ছবির পেছনে বাংলাদেশের ম্যাপ (কাজের জায়গাগুলো জ্বলবে)', type: 'yesno' },
    { k: 'Map Places', label: 'ম্যাপে জ্বলবে যে জায়গাগুলো — প্রতি লাইনে: নাম | latitude | longitude', type: 'textarea' },
    { k: 'Map Labels', label: 'ম্যাপে সোনালি নামের ট্যাগ — প্রতি লাইনে: নাম | latitude | longitude', type: 'textarea' },
    { k: 'Show Company Logos', label: '"Bangladesh" লেখার নিচে আমার কোম্পানিগুলোর ছোট সোনালি লোগো', type: 'yesno' },
    { k: 'Show Flag', label: 'কোণায় ছোট বাংলাদেশের পতাকা (উড়বে)', type: 'yesno' },
    { k: 'Orbit Photo', label: 'ঘুরন্ত তিন কার্ডের মাঝের ছবি', type: 'image', folder: 'profile' },
    { k: 'Orbit Title', label: 'ঘুরন্ত কার্ড অংশের শিরোনাম' },
    { k: 'Orbit Cards', label: 'ঘুরন্ত কার্ডগুলো — প্রতি লাইনে: শিরোনাম | ছোট লেখা', type: 'textarea' },
    { k: 'Show Moments Strip', label: 'গ্যালারির ছবির চলমান সারি (বিশেষ ছবি আগে)', type: 'yesno' },
    { k: 'Show Experience Years', label: 'অভিজ্ঞতার পাতায় সাল/সময় দেখাবে', type: 'yesno' },
    { k: 'Show Hero Notes', label: 'নামের নিচে চলমান নোট (একটার পর একটা দুই পাশ থেকে আসবে)', type: 'yesno' },
    { k: 'Hero Notes', label: 'নোটগুলো — প্রতি লাইনে একটা নোট (প্রতিটা আলাদা রঙে দেখাবে)', type: 'textarea' },
    { k: 'Hero Slideshow Photos', label: 'আপনার আরও ছবি — হোম পেজের ফ্রেমে একটার পর একটা বদলাবে', type: 'images', folder: 'profile' },
    { k: 'Hero Background Images', label: 'ব্যাকগ্রাউন্ড ছবি — আলোর মতো একটার পর একটা আসবে', type: 'images', folder: 'assets' },
    { k: 'Home Sections', label: 'হোম পেজের অংশগুলোর ক্রম ও দেখানো/লুকানো', type: 'homeorder' },
    { k: 'Show Photo Ticker', label: 'ছবির উপরে চলমান রঙিন লাইন', type: 'yesno' },
    { k: 'Photo Ticker Text', label: 'চলমান লাইনের লেখা (বাক্যগুলোর মাঝে ✦ দিন)', type: 'textarea' },
    { k: 'Show Stats', label: 'পরিসংখ্যান কার্ড (সংখ্যা গুনে উঠবে)', type: 'yesno' },
    { k: 'Show Apps Strip', label: 'অ্যাপ ও ওয়েবসাইটের চলমান সারি', type: 'yesno' },
    { k: 'Mouse Glow Effect', label: 'কম্পিউটারে মাউসের সাথে সোনালি আলো', type: 'yesno' },
    { section: 'ঘোষণা (Notice)' },
    { k: 'Show Notice', label: 'উপরে ঘোষণা দেখাবে', type: 'yesno' },
    { k: 'Notice Text', label: 'ঘোষণার লেখা' },
    { k: 'Notice Link', label: 'ঘোষণার লিংক (ঐচ্ছিক)' },
    { section: 'যোগাযোগ' },
    { k: 'Show Contact Form', label: 'Contact পেজে মেসেজ ফর্ম', type: 'yesno' },
    { k: 'Allow Attachments', label: 'মেসেজের সাথে ছবি/PDF পাঠানো যাবে', type: 'yesno' },
    { k: 'Email Notifications', label: 'নতুন মেসেজ এলে আমাকে ইমেইল করবে', type: 'yesno' },
    { k: 'Show WhatsApp Button', label: 'কোণায় WhatsApp বাটন', type: 'yesno' },
    { section: 'ফুটার' },
    { k: 'Footer Quote', label: 'ফুটারের উক্তি' },
    { k: 'Footer Text', label: 'ফুটারের লেখা' },
    { k: 'Show Date Time', label: 'ফুটারে আজকের তারিখ ও সময়', type: 'yesno' }
  ];

  /* Default menus. Labels, order and visibility can be changed in Admin → Menus. */
  const DEFAULT_MENUS = [
    { key: 'home', label: 'Home', bn: 'হোম', icon: 'home' },
    { key: 'about', label: 'About Me', bn: 'আমার সম্পর্কে', icon: 'user' },
    { key: 'education', label: 'Education', bn: 'শিক্ষা', icon: 'grad' },
    { key: 'experience', label: 'Experience', bn: 'অভিজ্ঞতা', icon: 'briefcase' },
    { key: 'training', label: 'Training & Skills', bn: 'ট্রেনিং ও দক্ষতা', icon: 'award' },
    { key: 'achievements', label: 'Achievements', bn: 'অর্জন', icon: 'trophy' },
    { key: 'career', label: 'Career', bn: 'ক্যারিয়ার', icon: 'rocket' },
    { key: 'activities', label: 'Activities', bn: 'কার্যক্রম', icon: 'users' },
    { key: 'apps', label: 'My Apps', bn: 'আমার অ্যাপ', icon: 'apps' },
    { key: 'websites', label: 'My Websites', bn: 'আমার ওয়েবসাইট', icon: 'monitor' },
    { key: 'blog', label: 'Blog', bn: 'ব্লগ', icon: 'pen' },
    { key: 'gallery', label: 'Gallery', bn: 'গ্যালারি', icon: 'image' },
    { key: 'videos', label: 'Videos', bn: 'ভিডিও', icon: 'video' },
    { key: 'travel', label: 'Travel', bn: 'ভ্রমণ', icon: 'plane' },
    { key: 'cv', label: 'CV', bn: 'সিভি', icon: 'file' },
    { key: 'contact', label: 'Contact', bn: 'যোগাযোগ', icon: 'mail' }
  ];
  const MENU_ICONS = ['home', 'user', 'grad', 'briefcase', 'award', 'trophy', 'rocket', 'users', 'apps', 'monitor', 'pen', 'image', 'video', 'plane', 'file', 'mail', 'star', 'heart', 'globe', 'store', 'trend', 'box', 'calendar', 'bell', 'link', 'sparkle', 'shield', 'quote'];
  function resolveMenus(rows, withHidden) {
    const byKey = {};
    (rows || []).forEach(r => { if (r.Key) byKey[String(r.Key).toLowerCase()] = r; });
    const out = DEFAULT_MENUS.map((d, i) => {
      const r = byKey[d.key] || {};
      return { key: d.key, type: 'builtin', label: r.Label || d.label, bn: r['Label BN'] || d.bn, icon: r.Icon || d.icon,
        order: r.Order !== undefined && r.Order !== '' ? parseFloat(r.Order) : (i + 1) * 10, visible: !r.Status || String(r.Status).toLowerCase() !== 'draft', row: r.ID ? r : null };
    });
    (rows || []).forEach(r => {
      const t = String(r.Type || '').toLowerCase();
      if (t !== 'page' && t !== 'link') return;
      out.push({ key: 'p/' + r.ID, id: r.ID, type: t, label: r.Label || 'Page', bn: r['Label BN'] || r.Label || 'পাতা', icon: r.Icon || 'star',
        order: r.Order !== '' && r.Order !== undefined ? parseFloat(r.Order) : 999, visible: String(r.Status || '').toLowerCase() === 'published', url: r.URL, content: r.Content, image: r.Image, row: r });
    });
    out.sort((a, b) => (isNaN(a.order) ? 999 : a.order) - (isNaN(b.order) ? 999 : b.order));
    return withHidden ? out : out.filter(m => m.visible);
  }
  const HOME_SECTIONS = [
    { k: 'hero', label: 'বড় ছবি, ম্যাপ ও নাম (Hero)' }, { k: 'menu', label: 'মেনুর টাইলস' }, { k: 'orbit', label: 'দ্বিতীয় ছবি ও ঘুরন্ত তিন কার্ড' },
    { k: 'moments', label: 'গ্যালারির চলমান ছবি' }, { k: 'cards', label: 'About / Journey / Blog / Travel কার্ড' },
    { k: 'apps', label: 'অ্যাপ ও ওয়েবসাইটের চলমান সারি' }, { k: 'social', label: 'সোশ্যাল মিডিয়া আইকন' }, { k: 'testimonials', label: 'Testimonials' }, { k: 'activities', label: 'সাম্প্রতিক কার্যক্রম' }
  ];
  function homeOrder(v) {
    const parts = String(v || '').split(',').map(x => x.trim()).filter(Boolean);
    const out = [];
    parts.forEach(p => { const off = p[0] === '!'; const k = p.replace(/^!/, ''); if (HOME_SECTIONS.some(h => h.k === k) && !out.some(o => o.k === k)) out.push({ k, on: !off }); });
    // a part missing from the saved order goes right after the part that comes before it by default
    HOME_SECTIONS.forEach((h, i) => {
      if (out.some(o => o.k === h.k)) return;
      let at = out.length;
      for (let j = i - 1; j >= 0; j--) { const p = out.findIndex(o => o.k === HOME_SECTIONS[j].k); if (p > -1) { at = p + 1; break; } }
      out.splice(at, 0, { k: h.k, on: true });
    });
    return out;
  }
  const NAV = DEFAULT_MENUS.map(m => ({ route: m.key === 'home' ? '' : m.key, label: m.label, icon: m.icon }));

  /* UI words in English and Bangla */
  const I18N = {
    en: { viewAll: 'View All', viewDetails: 'View Details', readMore: 'Read More', downloadCV: 'Download CV', contactMe: 'Contact Me', aboutMe: 'About Me',
      search: 'Search...', all: 'All', comingSoon: 'New content is coming soon.', nothingFound: 'Nothing found', getInTouch: 'Get In Touch', share: 'Share',
      shareProfile: 'Share Profile', copyLink: 'Copy link', copied: 'Link copied', send: 'Send Message', sending: 'Sending...', sent: 'Thank you! Your message has been sent.',
      yourName: 'Your Name *', yourEmail: 'Your Email', yourPhone: 'Your Phone', subject: 'Subject', yourMessage: 'Your Message *', attach: 'Attach photo / PDF (optional, max 3, 5MB each)',
      protectedItems: 'protected items', unlock: 'Unlock', accessPassword: 'Access password', enterAccess: 'Some items are private. Enter the access password to see them.',
      latestActivities: 'Latest Activities', myJourney: 'My Journey', myBlog: 'My Blog', travel: 'Travel & Memories', testimonials: 'What People Say',
      myApps: 'My Apps', myWebsites: 'My Websites', openApp: 'Open App', visit: 'Visit Website', loginReq: 'Login required', openAll: 'Open for all',
      products: 'Products', priceList: 'Price List', offers: 'Offers & News', achievements: 'Achievements', responsibilities: 'Responsibilities',
      companyWebsite: 'Company Website', moments: 'Work Moments', details: 'Details', present: 'Present', current: 'Current', monthly: 'Monthly Summary',
      printCV: 'Print / Save as PDF', scanQR: 'Scan to open my website', likes: 'likes', like: 'Like', minRead: 'min read', today: 'Today',
      years: 'Years Experience', trainings: 'Trainings & Certifications', activitiesN: 'Professional Activities', places: 'Places Visited', posts: 'Blog Posts', photos: 'Photos & Memories', appsN: 'Apps Built',
      notFound: 'Page not found', goHome: 'Go Home', home: 'Home', location: 'Location', email: 'Email', phone: 'Phone', officePhone: 'Office Phone', name: 'Name', designation: 'Designation', company: 'Company', territory: 'Territory',
      skills: 'My Skills', goals: 'My Goals & Future Plans', interests: 'My Thoughts & Interests', proSkills: 'Professional Skills', perSkills: 'Personal Skills', trainCert: 'Trainings & Certificates',
      watch: 'Watch video', education: 'Education', experience: 'Experience', training: 'Training', enter: 'Enter Website', welcome: 'Welcome' },
    bn: { viewAll: 'সব দেখুন', viewDetails: 'বিস্তারিত', readMore: 'আরও পড়ুন', downloadCV: 'সিভি ডাউনলোড', contactMe: 'যোগাযোগ', aboutMe: 'আমার সম্পর্কে',
      search: 'খুঁজুন...', all: 'সব', comingSoon: 'শীঘ্রই নতুন তথ্য আসছে।', nothingFound: 'কিছু পাওয়া যায়নি', getInTouch: 'যোগাযোগ করুন', share: 'শেয়ার',
      shareProfile: 'প্রোফাইল শেয়ার', copyLink: 'লিংক কপি', copied: 'লিংক কপি হয়েছে', send: 'মেসেজ পাঠান', sending: 'পাঠানো হচ্ছে...', sent: 'ধন্যবাদ! আপনার মেসেজ পৌঁছেছে।',
      yourName: 'আপনার নাম *', yourEmail: 'আপনার ইমেইল', yourPhone: 'আপনার ফোন', subject: 'বিষয়', yourMessage: 'আপনার মেসেজ *', attach: 'ছবি / PDF যুক্ত করুন (ঐচ্ছিক, সর্বোচ্চ ৩টি, প্রতিটি ৫MB)',
      protectedItems: 'টি সুরক্ষিত আইটেম', unlock: 'খুলুন', accessPassword: 'অ্যাক্সেস পাসওয়ার্ড', enterAccess: 'কিছু তথ্য সুরক্ষিত। দেখতে অ্যাক্সেস পাসওয়ার্ড দিন।',
      latestActivities: 'সাম্প্রতিক কার্যক্রম', myJourney: 'আমার পথচলা', myBlog: 'আমার ব্লগ', travel: 'ভ্রমণ ও স্মৃতি', testimonials: 'অন্যরা যা বলেন',
      myApps: 'আমার অ্যাপ', myWebsites: 'আমার ওয়েবসাইট', openApp: 'অ্যাপ খুলুন', visit: 'ওয়েবসাইট দেখুন', loginReq: 'লগইন লাগবে', openAll: 'সবার জন্য খোলা',
      products: 'প্রোডাক্ট', priceList: 'প্রাইস লিস্ট', offers: 'অফার ও খবর', achievements: 'অর্জন', responsibilities: 'দায়িত্ব',
      companyWebsite: 'কোম্পানির ওয়েবসাইট', moments: 'কাজের মুহূর্ত', details: 'বিস্তারিত', present: 'বর্তমান', current: 'বর্তমান', monthly: 'মাসিক সারাংশ',
      printCV: 'প্রিন্ট / PDF সেভ', scanQR: 'স্ক্যান করে আমার ওয়েবসাইট খুলুন', likes: 'লাইক', like: 'লাইক', minRead: 'মিনিট পড়া', today: 'আজ',
      years: 'বছরের অভিজ্ঞতা', trainings: 'ট্রেনিং ও সার্টিফিকেট', activitiesN: 'পেশাগত কার্যক্রম', places: 'ঘুরে দেখা স্থান', posts: 'ব্লগ লেখা', photos: 'ছবি ও স্মৃতি', appsN: 'বানানো অ্যাপ',
      notFound: 'পাতাটি পাওয়া যায়নি', goHome: 'হোমে যান', home: 'হোম', location: 'অবস্থান', email: 'ইমেইল', phone: 'ফোন', officePhone: 'অফিস ফোন', name: 'নাম', designation: 'পদবি', company: 'প্রতিষ্ঠান', territory: 'কর্মএলাকা',
      skills: 'আমার দক্ষতা', goals: 'লক্ষ্য ও ভবিষ্যৎ পরিকল্পনা', interests: 'চিন্তাভাবনা ও আগ্রহ', proSkills: 'পেশাগত দক্ষতা', perSkills: 'ব্যক্তিগত দক্ষতা', trainCert: 'ট্রেনিং ও সার্টিফিকেট',
      watch: 'ভিডিও দেখুন', education: 'শিক্ষা', experience: 'অভিজ্ঞতা', training: 'ট্রেনিং', enter: 'ওয়েবসাইটে ঢুকুন', welcome: 'স্বাগতম' }
  };

  /* ───────── Demo data (only used when API_URL is empty) ───────── */
  function demoSeed() {
    const kv = (pairs) => pairs.map(([k, v, s]) => ({ Field: k, Value: v, Status: s || 'Published' }));
    return {
      personal: kv([
        ['Full Name', 'Md Safayat Hossain'], ['Greeting', "Hello, I'm"],
        ['Designation', 'Territory Sales Manager (TSM)'], ['Company', 'Savoy Ice Cream Factory Limited'],
        ['Territory', 'Dohar Territory'], ['Location', 'Dohar, Dhaka, Bangladesh'],
        ['Hero Tagline', 'Explore my journey, achievements and the beautiful moments of my life...'],
        ['Short Intro', ''], ['About Me', ''], ['Goals & Future Plans', ''], ['Thoughts & Interests', ''],
        ['Email', ''], ['Phone', '', 'Draft'], ['WhatsApp', '', 'Draft'], ['Address', '', 'Draft'],
        ['Profile Photo', ''], ['About Photo', ''], ['CV File', ''],
        ['Hero Script Line', 'Work Hard... Dream Big...'], ['Signature Text', 'Keep Smiling...']
      ]),
      settings: [
        ['Site Title', 'Md Safayat Hossain – Personal Portfolio'],
        ['Meta Description', 'Personal portfolio of Md Safayat Hossain.'],
        ['Logo Text', 'SH'], ['Logo Subtitle', 'Dream • Plan • Achieve'], ['Primary Color', '#0B1F4B'], ['Accent Color', '#F5B301'], ['Default Theme', 'dark'],
        ['Footer Quote', 'Life is a journey, not a destination...'], ['Footer Text', 'Made with love for a better tomorrow'], ['Show Stats', 'Yes'],
        ['Show Contact Form', 'Yes'], ['Show Date Time', 'Yes'], ['Default Language', 'en'], ['Allow Attachments', 'Yes'], ['Show Apps Strip', 'Yes'],
        ['Show WhatsApp Button', 'Yes'], ['Show Loading Animation', 'Yes'], ['Mouse Glow Effect', 'Yes'], ['Show Notice', 'No'],
        ['Loading Logo Text', 'SH'], ['Loading Subtitle', 'Safayat Hossain'], ['Show Welcome Screen', 'Yes'], ['Welcome Title', 'Welcome to my world!'],
        ['Welcome Message', "Thank you for visiting my website. I'm truly glad you are here — explore my journey, my work and my moments."], ['Welcome Seconds', '3'],
        ['Header Clock', 'Yes'], ['Show Weather', 'Yes'], ['Weather Auto Location', 'Yes'], ['Weather Place', 'Dhaka'], ['Weather Latitude', '23.81'], ['Weather Longitude', '90.41'], ['Show Photo Ticker', 'No'], ['Photo Ticker Text', 'Welcome to my website ✦ Thank you for visiting ✦ আমার ওয়েবসাইটে আপনাকে স্বাগতম'],
        ['Home Sections', 'hero,menu,cards,apps,testimonials,activities']
      ].map(([k, v]) => ({ Setting: k, Value: v })),
      education: [
        { ID: 'seed-edu-1', Degree: 'MBA', 'Passing Year': 'Running', Status: 'Draft', Order: '1' },
        { ID: 'seed-edu-2', Degree: 'BBA', 'Board / University': 'National University', Status: 'Draft', Order: '2' }
      ],
      experience: [
        { ID: 'seed-exp-1', Designation: 'Territory Sales Manager (TSM)', Company: 'Savoy Ice Cream Factory Limited', Department: 'Sales', Location: 'Dohar Territory', 'Current Job': 'Yes', Status: 'Draft', Order: '1' }
      ],
      menus: [], products: [], videos: [], apps: [], websites: [], testimonials: [],
      training: [], career: [], blog: [], gallery: [], travel: [],
      professional: [], market: [], sales: [], social: [], messages: []
    };
  }
  const DEMO_KEY = 'sh_demo_db_v2';
  function demoDB() {
    try { const s = localStorage.getItem(DEMO_KEY); if (s) return JSON.parse(s); } catch (e) {}
    const d = demoSeed(); demoSave(d); return d;
  }
  function demoSave(d) { try { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); } catch (e) { console.warn('Demo storage full', e); } }
  const pub = (r) => String(r.Status || '').toLowerCase() === 'published';
  function kvToObj(rows, keyCol, onlyPub) {
    const o = {};
    (rows || []).forEach(r => { if (!r[keyCol]) return; if (onlyPub && 'Status' in r && !pub(r)) return; o[r[keyCol]] = r.Value || ''; });
    return o;
  }
  function demoPublic() {
    const d = demoDB();
    const out = { updated: new Date().toISOString(), personal: kvToObj(d.personal, 'Field', true), settings: kvToObj(d.settings, 'Setting'), protectedCounts: {}, likes: d._likes || {}, hasAccessPassword: !!d._access, hasAppPin: !!d._apppin };
    Object.keys(SECTIONS).concat(['menus']).forEach(k => {
      const rows = d[k] || [];
      const prot = rows.filter(r => String(r.Status).toLowerCase() === 'protected').length;
      if (prot) out.protectedCounts[k] = prot;
      out[k] = rows.filter(r => pub(r) || (k === 'menus' && String(r.Type).toLowerCase() === 'builtin')).map(r => {
        const c = Object.assign({}, r);
        if ('Certificate Public' in c && String(c['Certificate Public']).toLowerCase() !== 'yes') c.Certificate = '';
        if (k === 'experience' && String(c['Price List Access']).toLowerCase() === 'protected') { if (c['Price List']) c['Price List Locked'] = 'Yes'; c['Price List'] = ''; }
        if (k === 'apps' && !/open/i.test(String(c.Access || ''))) { c['App Link'] = ''; c.Locked = 'Yes'; }
        return c;
      });
    });
    return out;
  }
  function uid(p) { return (p || 'id') + '-' + Math.random().toString(36).slice(2, 10); }
  function nowText() { const d = new Date(); return d.toISOString().slice(0, 10) + ' ' + d.toTimeString().slice(0, 5); }

  async function demoPost(body) {
    const d = demoDB();
    const a = body.action;
    if (a === 'login') return body.password === 'demo' ? { ok: true, token: 'demo' } : { ok: false, error: 'Demo mode password is: demo' };
    if (a === 'contact') {
      d.messages.push({ ID: uid('msg'), Date: nowText(), Name: body.name, Email: body.email, Phone: body.phone, Subject: body.subject, Message: body.message, Read: 'No', Attachments: (body.files || []).map(f => f.name + ' (demo)').join('\n') });
      demoSave(d); return { ok: true };
    }
    if (a === 'getAll') return { ok: true, data: Object.assign({ folders: {}, sheetUrl: CFG.SHEET_URL, rootUrl: CFG.DRIVE_URL, visits: d._visits || {}, likes: d._likes || {}, hasAccessPassword: !!d._access, hasAppPin: !!d._apppin, backendVersion: 4, appsMerged: d.apps, visitLog: d._vlog || [], ratings: d._ratings || [] }, d) };
    if (a === 'hit') { const v = d._visits = d._visits || { total: 0, days: {} }; const day = new Date().toISOString().slice(0, 10); v.total++; v.days[day] = (v.days[day] || 0) + 1; (d._vlog = d._vlog || []).push({ Time: new Date().toISOString().slice(0, 16).replace('T', ' '), Area: body.area || '', Region: body.region || '', Country: body.country || '', Device: body.device || '', 'Came From': body.ref || '', Page: body.page || '' }); demoSave(d); return { ok: true }; }
    if (a === 'rate') { (d._ratings = d._ratings || []).push({ Time: new Date().toISOString().slice(0, 16).replace('T', ' '), Stars: String(body.stars || ''), Email: body.email || '', Area: body.area || '', Comment: '' }); demoSave(d); return { ok: true }; }
    if (a === 'like') { const l = d._likes = d._likes || {}; l[body.id] = (l[body.id] || 0) + 1; demoSave(d); return { ok: true, likes: l[body.id] }; }
    if (a === 'setAppPin') { d._apppin = body.pin || ''; demoSave(d); return { ok: true }; }
    if (a === 'openApp') {
      const app = (d.apps || []).find(x => x.ID === body.id); if (!app) return { ok: false, error: 'App not found' };
      if (/open/i.test(app.Access || '')) return { ok: true, url: app['App Link'] };
      return d._apppin && body.pin === d._apppin ? { ok: true, url: app['App Link'] } : { ok: false, error: 'Wrong PIN' };
    }
    if (a === 'setAccessPassword') { d._access = body.newPassword || ''; demoSave(d); return { ok: true }; }
    if (a === 'unlock') {
      if (!d._access || body.password !== d._access) return { ok: false, error: 'Wrong access password' };
      const out = {};
      Object.keys(SECTIONS).forEach(k => { const r = (d[k] || []).filter(x => String(x.Status).toLowerCase() === 'protected' || (pub(x) && ((k === 'experience' && String(x['Price List Access']).toLowerCase() === 'protected') || (x.Certificate && String(x['Certificate Public']).toLowerCase() !== 'yes')))); if (r.length) out[k] = r; });
      return { ok: true, data: out };
    }
    if (a === 'saveRow') {
      const list = d[body.tab] = d[body.tab] || [];
      const row = Object.assign({}, body.row);
      if (!row.ID) row.ID = uid(body.tab.slice(0, 3));
      row.Updated = nowText();
      const i = list.findIndex(r => r.ID === row.ID);
      if (i < 0 && !row.Status && body.tab !== 'messages') row.Status = 'Draft';
      if (i > -1) list[i] = Object.assign(list[i], row); else list.push(row);
      demoSave(d); return { ok: true, row: i > -1 ? list[i] : row };
    }
    if (a === 'deleteRow') { d[body.tab] = (d[body.tab] || []).filter(r => r.ID !== body.id); demoSave(d); return { ok: true }; }
    if (a === 'saveKV') {
      const keyCol = body.tab === 'personal' ? 'Field' : 'Setting';
      const list = d[body.tab];
      body.items.forEach(it => {
        let r = list.find(x => x[keyCol] === it.key);
        if (!r) { r = { [keyCol]: it.key }; list.push(r); }
        r.Value = it.value; if (it.status) r.Status = it.status;
      });
      demoSave(d); return { ok: true, data: list };
    }
    if (a === 'upload') {
      // demo: keep the (compressed) file inside the browser
      return { ok: true, id: '', url: body.dataUrl || ('data:' + body.mimeType + ';base64,' + body.data), name: body.name, isPublic: true };
    }
    if (a === 'backup') return { ok: true, url: '#', name: 'Demo mode: no Drive backup' };
    if (a === 'changePassword') return { ok: false, error: 'Demo mode: password is always "demo"' };
    if (a === 'setFilePublic' || a === 'logout') return { ok: true };
    return { ok: false, error: 'Unknown action' };
  }

  /* ───────── API client ───────── */
  async function apiGetPublic() {
    if (DEMO) return demoPublic();
    const res = await fetch(API + (API.includes('?') ? '&' : '?') + 'action=public&t=' + Date.now(), { method: 'GET', redirect: 'follow' });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || 'Could not load data');
    return j.data;
  }
  async function apiPost(body) {
    if (DEMO) return demoPost(body);
    const res = await fetch(API, { method: 'POST', redirect: 'follow', body: JSON.stringify(body) }); // text/plain: no CORS preflight
    return res.json();
  }

  /* ───────── Helpers ───────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function driveId(url) {
    const s = String(url || '');
    if (!s || s.startsWith('data:')) return '';
    let m = s.match(/\/d\/([-\w]{20,})/) || s.match(/[?&]id=([-\w]{20,})/) || s.match(/^([-\w]{25,})$/);
    return m ? m[1] : '';
  }
  function imgUrl(url, w) {
    const s = String(url || '').trim();
    if (!s) return '';
    if (s.startsWith('data:')) return s;
    const id = driveId(s);
    if (id) return 'https://lh3.googleusercontent.com/d/' + id + '=w' + (w || 1200);
    return s;
  }
  function imgFallback(url, w) {
    const id = driveId(url);
    return id ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + (w || 1200) : '';
  }
  function fileUrl(url) {
    const id = driveId(url);
    return id ? 'https://drive.google.com/file/d/' + id + '/view' : String(url || '');
  }
  function list(v) { const t = String(v || ''); return t.split(t.includes('data:') ? /\n+/ : /[\n,]+/).map(s => s.trim()).filter(Boolean); }
  function lines(v) { return String(v || '').split(/\n+/).map(s => s.replace(/^[-•*]\s*/, '').trim()).filter(Boolean); }
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function parseDate(v) {
    const s = String(v || '').trim();
    let m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
    if (m) return new Date(+m[1], +m[2] - 1, +(m[3] || 1));
    m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    m = s.match(/^(\d{4})$/);
    if (m) return new Date(+m[1], 0, 1);
    return null;
  }
  function fmtDate(v, monthOnly) {
    const s = String(v || '').trim();
    if (!s) return '';
    if (/^\d{4}$/.test(s)) return s;
    const d = parseDate(s);
    if (!d || isNaN(d)) return s;
    const ym = /^\d{4}-\d{1,2}$/.test(s) || monthOnly;
    return ym ? MONTHS[d.getMonth()] + ' ' + d.getFullYear() : d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function sortRows(rows, dateField) {
    return rows.slice().sort((a, b) => {
      const oa = parseFloat(a.Order), ob = parseFloat(b.Order);
      if (!isNaN(oa) || !isNaN(ob)) { if (isNaN(oa)) return 1; if (isNaN(ob)) return -1; if (oa !== ob) return oa - ob; }
      const da = parseDate(a[dateField]), db = parseDate(b[dateField]);
      return (db ? db.getTime() : 0) - (da ? da.getTime() : 0);
    });
  }
  function byDateDesc(rows, f) {
    return rows.slice().sort((a, b) => { const da = parseDate(a[f]), db = parseDate(b[f]); return (db ? db.getTime() : 0) - (da ? da.getTime() : 0); });
  }
  /* Tiny, safe Markdown: **bold**, *italic*, # headings, - lists, > quotes, links, images */
  function md(src) {
    const text = esc(String(src || '').replace(/\r/g, ''));
    const inline = (s) => s
      .replace(/!\[([^\]]*)\]\((https?:[^)\s]+|[^)\s]+)\)/g, (m, alt, u) => '<img loading="lazy" src="' + esc(imgUrl(u.replace(/&amp;/g, '&'), 1400)) + '" alt="' + alt + '">')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    const blocks = text.split(/\n{2,}/);
    return blocks.map(b => {
      const t = b.trim();
      if (!t) return '';
      let m;
      if ((m = t.match(/^(#{1,3})\s+(.*)$/))) { const n = m[1].length + 1; return '<h' + n + '>' + inline(m[2]) + '</h' + n + '>'; }
      if (/^(&gt;)\s?/.test(t)) return '<blockquote>' + inline(t.replace(/^&gt;\s?/gm, '')).replace(/\n/g, '<br>') + '</blockquote>';
      if (t.split('\n').every(l => /^\s*[-*•]\s+/.test(l))) return '<ul>' + t.split('\n').map(l => '<li>' + inline(l.replace(/^\s*[-*•]\s+/, '')) + '</li>').join('') + '</ul>';
      if (t.split('\n').every(l => /^\s*\d+[.)]\s+/.test(l))) return '<ol>' + t.split('\n').map(l => '<li>' + inline(l.replace(/^\s*\d+[.)]\s+/, '')) + '</li>').join('') + '</ol>';
      return '<p>' + inline(t).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  function plain(src, n) {
    const s = String(src || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[#*>_`-]/g, '').replace(/\s+/g, ' ').trim();
    return n && s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;
  }
  function youtubeEmbed(url) {
    const s = String(url || '');
    const m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    if (m) return 'https://www.youtube.com/embed/' + m[1];
    const id = driveId(s);
    if (id) return 'https://drive.google.com/file/d/' + id + '/preview';
    return '';
  }

  /* ───────── Icons (inline SVG, no external library) ───────── */
  const P = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h5v-6h4v6h5V9.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    grad: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/><path d="M22 9v6"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M3 13h18"/>',
    award: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
    rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M9 12a22 22 0 0 1 11-9 22 22 0 0 1-9 11z"/><path d="M9 12H5l2-4h5M12 15v4l4-2v-5"/>',
    pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>',
    plane: '<path d="M10.5 13.5 3 11l1.5-1.5 8 1L17 6c1-1 3-1.5 3.5-1s0 2.5-1 3.5l-4.5 4.5 1 8L14.5 22 12 14.5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.6 0 4.5 2 4.5 5"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
    send: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    pin: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    quote: '<path d="M10 7H6a2 2 0 0 0-2 2v4h5v5H4M20 7h-4a2 2 0 0 0-2 2v4h5v5h-5" />',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M10 21v-3h4v3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.1 3.9M6.6 6.6C3.8 8.3 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>',
    logout: '<path d="M15 4h4v16h-4M10 17l-5-5 5-5M5 12h11"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    save: '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v5h7M8 21v-7h8v7"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v6H4V6h6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.3l1-6.2L3 9.7l6.2-.9z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    store: '<path d="M3 9l2-5h14l2 5"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v9h14v-9M10 21v-5h4v5"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    file: '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    heart: '<path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z"/>',
    sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    up: '<path d="m6 15 6-6 6 6"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M4 3v5h5M20 21v-5h-5"/>',
    apps: '<rect x="3" y="3" width="5" height="5" rx="1.2"/><rect x="9.5" y="3" width="5" height="5" rx="1.2"/><rect x="16" y="3" width="5" height="5" rx="1.2"/><rect x="3" y="9.5" width="5" height="5" rx="1.2"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.2"/><rect x="16" y="9.5" width="5" height="5" rx="1.2"/><rect x="3" y="16" width="5" height="5" rx="1.2"/><rect x="9.5" y="16" width="5" height="5" rx="1.2"/><rect x="16" y="16" width="5" height="5" rx="1.2"/>',
    monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    video: '<rect x="2" y="5" width="14" height="14" rx="2"/><path d="m16 10 6-3v10l-6-3z"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    link: '<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    clip: '<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    lang: '<path d="M4 5h9M8.5 3v2M6 5c1 4 4 7 7 8M11 5c-1 4-4 7-7 8"/><path d="m13 21 4-9 4 9M14.5 18h5"/>',
    chart: '<path d="M3 3v18h18"/><path d="M8 17V11M13 17V7M18 17v-4"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>'
  };
  const BRAND = {
    facebook: '<path fill="currentColor" stroke="none" d="M14 8.5V6.8c0-.8.5-1 1-1h2V2.2L14.3 2C11.3 2 10.5 4 10.5 6v2.5H8V12h2.5v10H14V12h2.7l.4-3.5z"/>',
    linkedin: '<path fill="currentColor" stroke="none" d="M4.5 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3 8.5h3V21H3zM9 8.5h2.9v1.7c.5-.9 1.7-2 3.6-2 3.5 0 4.5 2.2 4.5 5.4V21h-3v-6.4c0-1.6-.3-3-2.1-3-1.9 0-2.9 1.1-2.9 3.1V21H9z"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>',
    youtube: '<path fill="currentColor" stroke="none" d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .4-3.8 31 31 0 0 0-.4-3.8zM10 15.2V8.8l5.2 3.2z"/>',
    'x (twitter)': '<path fill="currentColor" stroke="none" d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z"/>',
    whatsapp: '<path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 1.8a8.2 8.2 0 1 1-4.2 15.3l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 0 1 12 3.8zm-3.3 4.3c-.2 0-.5 0-.7.3-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3 2.4 1 2.9.8 3.4.7.5 0 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4l-.5-.3-1.8-.9c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.3-.1-1.1-.4-2.1-1.3a8 8 0 0 1-1.5-1.9c-.1-.2 0-.4.1-.5l.4-.5.3-.4v-.5l-.8-2c-.2-.5-.4-.5-.6-.5h-.5z"/>',
    tiktok: '<path fill="currentColor" stroke="none" d="M16.5 3c.3 2.2 1.6 3.6 3.8 3.8v3.1a7 7 0 0 1-3.8-1.2v6.2A5.9 5.9 0 1 1 10.6 9v3.2a2.8 2.8 0 1 0 2.8 2.8V3z"/>',
    messenger: '<path d="M12 3C7 3 3 6.7 3 11.3c0 2.6 1.3 4.9 3.3 6.4V21l3-1.7c.9.3 1.8.4 2.7.4 5 0 9-3.7 9-8.4S17 3 12 3z"/><path d="M7.5 13.5l3-3.2 2.2 2 3.8-3.8-3 3.2-2.2-2z" fill="currentColor"/>',
    telegram: '<path d="M21.5 3.5L2.8 10.8c-1 .4-1 1.2-.1 1.5l4.7 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8L22.9 5c.3-1.3-.5-1.9-1.4-1.5z"/><path d="M7.5 13.8l10-6.3-7.6 7.4"/>',
    viber: '<path d="M12 2.5c-5 0-8.5 2.6-8.5 8.2 0 3.3 1.1 5.5 3.2 6.8V21l2.9-2.4c.8.1 1.6.2 2.4.2 5 0 8.5-2.6 8.5-8.1S17 2.5 12 2.5z"/><path d="M9 7.5c.4-.4 1-.4 1.3.1l.8 1.3c.2.4.1.8-.2 1.1l-.4.3c.4 1.1 1.3 2 2.4 2.4l.3-.4c.3-.3.7-.4 1.1-.2l1.3.8c.5.3.5.9.1 1.3-.9.9-2.2 1-3.6.2A8 8 0 0 1 8.8 11c-.8-1.4-.7-2.7.2-3.5z" fill="currentColor" stroke="none"/>',
    snapchat: '<path d="M12 3c-3 0-5 2.2-5 5.2v2.3l-1.6-.4c-.6 0-.8.7-.3 1l1.8 1c-.6 1.6-1.8 2.9-3.4 3.4.4.8 1.6 1 2.6 1.2.2.6.2 1.2.8 1.2.7 0 1.4-.4 2.4 0 1 .5 1.7 1.1 2.7 1.1s1.7-.6 2.7-1.1c1-.4 1.7 0 2.4 0 .6 0 .6-.6.8-1.2 1-.2 2.2-.4 2.6-1.2-1.6-.5-2.8-1.8-3.4-3.4l1.8-1c.5-.3.3-1-.3-1l-1.6.4V8.2C17 5.2 15 3 12 3z"/>',
    imo: '<rect x="3" y="4" width="18" height="14" rx="5"/><path d="M8 18l-1.5 3 4-3"/><circle cx="8.5" cy="11" r="1.1" fill="currentColor"/><circle cx="12" cy="11" r="1.1" fill="currentColor"/><circle cx="15.5" cy="11" r="1.1" fill="currentColor"/>',
    threads: '<path d="M16.5 11.2c-.3-2.4-1.9-3.7-4.3-3.7-1.6 0-2.9.7-3.6 1.9M16.5 11.2c-3.9-.5-6.6.4-6.4 2.6.2 2.2 4.2 2.3 5.6.3.9-1.2 1-2.6.8-2.9zM16.5 11.2c2 .9 3 2.5 2.5 4.7-.8 3.4-4 5.1-7.3 5.1C7 21 4 17.6 4 12s3-9 7.8-9c3.7 0 6.3 1.9 7.2 5.2"/>',
    pinterest: '<circle cx="12" cy="12" r="9"/><path d="M11 8.5c2.8-.8 5.2.8 4.6 3.6-.4 2-2 3.2-3.6 2.5M11.6 10.5L9.5 20"/>',
    github: '<path fill="currentColor" stroke="none" d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.8c-2.8.6-3.4-1.2-3.4-1.2-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 3 .8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/>'
  };
  function icon(name, cls) {
    const key = String(name || '').toLowerCase();
    const body = BRAND[key] || P[key] || P.globe;
    return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }
  function socialIcon(platform) {
    const p = String(platform || '').toLowerCase();
    if (BRAND[p]) return icon(p);
    if (p.includes('twitter') || p === 'x') return icon('x (twitter)');
    if (p === 'email') return icon('mail');
    const hit = Object.keys(BRAND).find(k => p.includes(k.split(' ')[0]));
    return hit ? icon(hit) : icon('globe');
  }
  function socialHref(platform, url) {
    const p = String(platform || '').toLowerCase(), u = String(url || '').trim();
    if (p === 'email' && !u.startsWith('mailto:')) return 'mailto:' + u;
    if (p === 'whatsapp' && /^\+?\d[\d\s-]+$/.test(u)) return 'https://wa.me/' + u.replace(/\D/g, '');
    if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
    return 'https://' + u.replace(/^\/+/, '');
  }

  /* Colour helpers for theme settings */
  function hexToRgb(h) {
    const m = String(h || '').trim().match(/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
  }
  function applyTheme(settings) {
    const root = document.documentElement;
    const p = hexToRgb(settings['Primary Color']) || [11, 31, 75];
    const a = hexToRgb(settings['Accent Color']) || [245, 179, 1];
    root.style.setProperty('--navy-rgb', p.join(','));
    root.style.setProperty('--gold-rgb', a.join(','));
  }

  /* Image compression before upload (keeps Drive and the website fast) */
  function readFile(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }
  async function compressImage(file, maxSide, quality) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { dataUrl: await readFile(file), type: file.type, name: file.name };
    const dataUrl = await readFile(file);
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = dataUrl; });
    const scale = Math.min(1, (maxSide || 1920) / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
    const ctx = c.getContext('2d');
    const keepPng = file.type === 'image/png'; // PNG keeps its transparent background
    if (!keepPng) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const type = keepPng ? 'image/png' : 'image/jpeg';
    const out = c.toDataURL(type, quality || 0.85);
    const name = file.name.replace(/\.[^.]+$/, '') + (keepPng ? '.png' : '.jpg');
    return { dataUrl: out.length < dataUrl.length || !keepPng ? out : dataUrl, type, name };
  }

  window.Core = {
    CFG, API, DEMO, STATUS, SECTIONS, PERSONAL_FIELDS, SETTINGS_FIELDS, NAV, DEFAULT_MENUS, MENU_ICONS, resolveMenus, I18N, HOME_SECTIONS, homeOrder,
    apiGetPublic, apiPost, demoPublic,
    esc, driveId, imgUrl, imgFallback, fileUrl, list, lines, parseDate, fmtDate, sortRows, byDateDesc, md, plain,
    youtubeEmbed, icon, socialIcon, socialHref, applyTheme, compressImage, readFile, kvToObj, pub
  };
})();
