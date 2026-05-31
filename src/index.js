'use strict';

async function setupPublicPermissions(strapi) {
  const publicRole = await strapi
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });

  if (!publicRole) return;

  const permissions = [
    { action: 'api::brand.brand.find' },
    { action: 'api::brand.brand.findOne' },
    { action: 'api::capability.capability.find' },
    { action: 'api::capability.capability.findOne' },
    { action: 'api::news.news.find' },
    { action: 'api::news.news.findOne' },
    { action: 'api::career.career.find' },
    { action: 'api::career.career.findOne' },
    { action: 'api::sustainability.sustainability.find' },
    { action: 'api::sustainability.sustainability.findOne' },
    { action: 'api::site-setting.site-setting.find' },
    { action: 'api::contact-message.contact-message.create' },
    // NOTE: the public role intentionally does NOT receive the default career-application
    // `create` action or `plugin::upload.content-api.upload`. CVs/portfolios are submitted
    // via the hardened endpoint `POST /api/career-applications/submit`, which validates
    // files server-side (size, MIME, magic bytes) and attaches them atomically.
  ];

  for (const perm of permissions) {
    const existing = await strapi
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action: perm.action, role: publicRole.id } });
    if (!existing) {
      await strapi.query('plugin::users-permissions.permission').create({
        data: { action: perm.action, role: publicRole.id },
      });
    }
  }

  // Revoke previously-granted public permissions if they exist in this DB
  // (legacy bootstrap granted them; we now route public uploads through a hardened endpoint).
  const revoked = [
    'plugin::upload.content-api.upload',
    'api::career-application.career-application.create',
  ];
  for (const action of revoked) {
    const existing = await strapi
      .query('plugin::users-permissions.permission')
      .findOne({ where: { action, role: publicRole.id } });
    if (existing) {
      await strapi.query('plugin::users-permissions.permission').delete({ where: { id: existing.id } });
      strapi.log.warn(`[security] Revoked public permission: ${action}`);
    }
  }
}

async function seedContent(strapi) {
  const brandCount = await strapi.query('api::brand.brand').count();
  if (brandCount > 0) {
    strapi.log.info('Content already seeded — skipping');
    return;
  }

  await strapi.query('api::brand.brand').createMany({
    data: [
      {
        name: 'Fusteka Ice Cream',
        name_ar: 'فستقة للآيس كريم',
        slug: 'fusteka-ice-cream',
        description: '<p>Fusteka Ice Cream is the flagship brand of Fusteka Group, bringing premium frozen desserts to Iraqi households for over two decades. Manufactured in our state-of-the-art facility in Basra, every product combines international quality standards with locally-inspired flavors that Iraqi consumers love.</p><p>From classic vanilla to exotic fruit blends, our extensive product range caters to retail, wholesale, and food service channels across Iraq. Our commitment to quality ingredients, strict hygiene standards, and innovative production techniques has made Fusteka Ice Cream a trusted name in every Iraqi home.</p>',
        description_ar: '<p>فستقة للآيس كريم هي العلامة التجارية الرائدة لمجموعة فستقة، حيث تقدم الحلويات المجمدة الفاخرة للأسر العراقية منذ أكثر من عقدين.</p>',
        foundedYear: 2000,
        website: 'https://fusteka.com',
        order: 1,
        publishedAt: new Date(),
      },
      {
        name: 'Jekor Food',
        name_ar: 'جيكور للأغذية',
        slug: 'jekor-food',
        description: '<p>Jekor Food is Fusteka Group\'s diversified food manufacturing division, producing a wide range of high-quality frozen and ambient food products for the Iraqi market. Our portfolio spans frozen vegetables, prepared meals, dairy alternatives, and specialty food items that meet the evolving tastes of Iraqi consumers.</p><p>With a focus on food safety, nutritional value, and consistent quality, Jekor Food serves both retail consumers and B2B clients including hotels, restaurants, and institutional caterers across Iraq.</p>',
        description_ar: '<p>جيكور للأغذية هي قسم تصنيع الأغذية المتنوع في مجموعة فستقة، حيث تنتج مجموعة واسعة من المنتجات الغذائية المجمدة عالية الجودة.</p>',
        foundedYear: 2005,
        website: 'https://jekor.com',
        order: 2,
        publishedAt: new Date(),
      },
    ],
  });

  await strapi.query('api::capability.capability').createMany({
    data: [
      {
        title: 'Manufacturing Excellence',
        title_ar: 'التصنيع المتميز',
        slug: 'manufacturing-excellence',
        description: '<p>Our manufacturing facilities in Basra feature modern production lines equipped with the latest technology in food processing, freezing, and packaging. With an annual production capacity of over 50,000 tons, we serve the entire Iraqi market and are expanding toward regional exports. Our facilities are HACCP certified and operate under strict quality control protocols.</p>',
        description_ar: '<p>تتميز مرافق التصنيع لدينا في البصرة بخطوط إنتاج حديثة مجهزة بأحدث التقنيات في تجهيز الأغذية.</p>',
        order: 1, publishedAt: new Date(),
      },
      {
        title: 'Quality Assurance',
        title_ar: 'ضمان الجودة',
        slug: 'quality-assurance',
        description: '<p>Quality is at the core of everything we do. Our dedicated QA team monitors every stage of production from raw material inspection to finished product testing. We adhere to international food safety standards including HACCP and ISO 22000, ensuring that every product leaving our facility meets the highest quality benchmarks.</p>',
        description_ar: '<p>الجودة هي جوهر كل ما نقوم به. يتابع فريق ضمان الجودة لدينا كل مرحلة من مراحل الإنتاج.</p>',
        order: 2, publishedAt: new Date(),
      },
      {
        title: 'Supply Chain & Distribution',
        title_ar: 'سلسلة التوريد والتوزيع',
        slug: 'supply-chain-distribution',
        description: '<p>Our extensive distribution network covers all 18 governorates of Iraq, reaching thousands of retail points, wholesalers, and food service operators. We operate a modern fleet of temperature-controlled vehicles ensuring product integrity from factory to consumer. Our cold chain infrastructure is among the most advanced in the Iraqi market.</p>',
        description_ar: '<p>تغطي شبكة التوزيع الواسعة لدينا جميع محافظات العراق الثمانية عشر.</p>',
        order: 3, publishedAt: new Date(),
      },
      {
        title: 'Innovation & R&D',
        title_ar: 'الابتكار والبحث والتطوير',
        slug: 'innovation-rd',
        description: '<p>Our Research & Development team continuously works on creating new products that cater to evolving consumer preferences. From developing new ice cream flavors inspired by regional tastes to improving nutritional profiles of our food products, innovation drives our growth. We collaborate with international food technology partners to bring global best practices to Iraq.</p>',
        description_ar: '<p>يعمل فريق البحث والتطوير لدينا باستمرار على ابتكار منتجات جديدة تلبي تفضيلات المستهلكين المتطورة.</p>',
        order: 4, publishedAt: new Date(),
      },
    ],
  });

  await strapi.query('api::news-article.news-article').createMany({
    data: [
      {
        title: 'Fusteka Group Expands Production Capacity in Basra',
        title_ar: 'مجموعة فستقة توسع طاقتها الإنتاجية في البصرة',
        slug: 'fusteka-expands-production-basra',
        excerpt: 'New production line investment increases ice cream manufacturing capacity by 40% to meet growing demand across Iraq.',
        excerpt_ar: 'استثمار في خط إنتاج جديد يزيد طاقة تصنيع الآيس كريم بنسبة 40٪.',
        content: '<p>Fusteka Group is pleased to announce the completion of a major expansion of its ice cream production facility in Basra, increasing manufacturing capacity by 40%. The new production line, equipped with the latest European technology, will enable us to better serve the growing demand for premium frozen desserts across Iraq.</p><p>This investment reinforces our commitment to the Iraqi market and our confidence in the country\'s economic potential. The expansion has also created 50 new jobs for the local community in Basra.</p>',
        content_ar: '<p>يسر مجموعة فستقة الإعلان عن الانتهاء من توسعة كبيرة لمنشأة إنتاج الآيس كريم في البصرة.</p>',
        category: 'Press Release', publishedDate: '2025-11-15',
        author: 'Fusteka Group Communications', featured: true, publishedAt: new Date(),
      },
      {
        title: 'Jekor Food Launches New Frozen Vegetable Line',
        title_ar: 'جيكور للأغذية تطلق خط خضروات مجمدة جديد',
        slug: 'jekor-launches-frozen-vegetables',
        excerpt: 'New product line supports Iraqi agriculture by sourcing locally grown vegetables for the frozen food market.',
        excerpt_ar: 'خط إنتاج جديد يدعم الزراعة العراقية من خلال توفير الخضروات المزروعة محلياً.',
        content: '<p>Jekor Food, a division of Fusteka Group, has launched a new line of frozen vegetables sourced from local Iraqi farms. The initiative supports domestic agriculture while providing consumers with high-quality, nutritious frozen vegetables produced to international standards.</p><p>The new line includes okra, peas, cauliflower, and mixed vegetable blends — all staples of Iraqi cuisine, now available in convenient frozen form.</p>',
        content_ar: '<p>أطلقت جيكور للأغذية، إحدى أقسام مجموعة فستقة، خطاً جديداً من الخضروات المجمدة.</p>',
        category: 'News', publishedDate: '2025-09-20',
        author: 'Product Development Team', featured: true, publishedAt: new Date(),
      },
      {
        title: 'Fusteka Group Achieves ISO 22000 Certification',
        title_ar: 'مجموعة فستقة تحصل على شهادة ISO 22000',
        slug: 'fusteka-iso-22000-certification',
        excerpt: 'International food safety certification reaffirms our commitment to the highest quality and safety standards.',
        excerpt_ar: 'شهادة سلامة الأغذية الدولية تؤكد التزامنا بأعلى معايير الجودة والسلامة.',
        content: '<p>Fusteka Group is proud to announce that all our production facilities in Basra have achieved ISO 22000:2018 certification for food safety management systems. This internationally recognized certification demonstrates our commitment to maintaining the highest food safety standards across all operations.</p><p>The certification process involved comprehensive audits of our facilities, processes, and documentation by accredited international inspectors.</p>',
        content_ar: '<p>تفتخر مجموعة فستقة بالإعلان عن حصول جميع منشآتها الإنتاجية في البصرة على شهادة ISO 22000:2018.</p>',
        category: 'Press Release', publishedDate: '2025-07-10',
        author: 'Quality Assurance Team', featured: false, publishedAt: new Date(),
      },
    ],
  });

  await strapi.query('api::career.career').createMany({
    data: [
      {
        title: 'Production Manager', title_ar: 'مدير إنتاج',
        slug: 'production-manager',
        description: '<p>We are seeking an experienced Production Manager to oversee our ice cream and food manufacturing operations in Basra. The ideal candidate will manage production lines, ensure quality standards, optimize efficiency, and lead a team of 50+ workers.</p><h3>Requirements</h3><ul><li>8+ years experience in food manufacturing</li><li>Knowledge of HACCP and ISO 22000</li><li>Strong leadership and problem-solving skills</li><li>Based in or willing to relocate to Basra</li></ul>',
        description_ar: '<p>نبحث عن مدير إنتاج ذو خبرة للإشراف على عمليات تصنيع الآيس كريم والأغذية في البصرة.</p>',
        location: 'Basra, Iraq', type: 'Full-time', department: 'Operations',
        featured: true, publishedAt: new Date(),
      },
      {
        title: 'Quality Control Specialist', title_ar: 'أخصائي مراقبة الجودة',
        slug: 'quality-control-specialist',
        description: '<p>Join our Quality Assurance team in Basra to ensure our products meet the highest standards of quality and safety. You will conduct inspections, manage laboratory testing, and maintain quality documentation.</p><h3>Requirements</h3><ul><li>Degree in Food Science or related field</li><li>3+ years QA experience</li><li>Knowledge of HACCP principles</li><li>Laboratory analysis skills</li></ul>',
        description_ar: '<p>انضم إلى فريق ضمان الجودة لدينا في البصرة لضمان تلبية منتجاتنا لأعلى معايير الجودة والسلامة.</p>',
        location: 'Basra, Iraq', type: 'Full-time', department: 'Quality',
        featured: true, publishedAt: new Date(),
      },
      {
        title: 'Sales Representative — Southern Iraq', title_ar: 'ممثل مبيعات - جنوب العراق',
        slug: 'sales-representative-south',
        description: '<p>Drive the growth of our brands across southern Iraq. You will manage distributor relationships, develop new accounts, and achieve sales targets in the region.</p><h3>Requirements</h3><ul><li>3+ years sales experience in FMCG</li><li>Strong negotiation skills</li><li>Knowledge of southern Iraq market</li><li>Valid driver\'s license</li></ul>',
        description_ar: '<p>قد نمو علاماتنا التجارية في جميع أنحاء جنوب العراق. ستدير علاقات الموزعين وتطور حسابات جديدة.</p>',
        location: 'Basra, Iraq', type: 'Full-time', department: 'Sales',
        featured: false, publishedAt: new Date(),
      },
      {
        title: 'Supply Chain Coordinator', title_ar: 'منسق سلسلة التوريد',
        slug: 'supply-chain-coordinator',
        description: '<p>Coordinate our supply chain operations including procurement, logistics, and inventory management. Ensure smooth flow of materials and finished products across our distribution network.</p><h3>Requirements</h3><ul><li>Degree in Supply Chain or Business</li><li>2+ years logistics experience</li><li>ERP system knowledge</li><li>Strong analytical skills</li></ul>',
        description_ar: '<p>تنسيق عمليات سلسلة التوريد لدينا بما في ذلك المشتريات والخدمات اللوجستية وإدارة المخزون.</p>',
        location: 'Basra, Iraq', type: 'Full-time', department: 'Supply Chain',
        featured: false, publishedAt: new Date(),
      },
    ],
  });

  await strapi.query('api::sustainability.sustainability').createMany({
    data: [
      {
        title: 'Ethical Operations',
        title_ar: 'العمليات الأخلاقية',
        slug: 'ethical-operations',
        content: '<p>We conduct our business with the highest ethical standards, transparency, and integrity. Our operations in Basra comply with Iraqi labor laws and international best practices. We are committed to fair wages, safe working conditions, and equal opportunities for all employees.</p>',
        content_ar: '<p>ندير أعمالنا بأعلى المعايير الأخلاقية والشفافية والنزاهة.</p>',
        pillar: 'Governance', publishedAt: new Date(),
      },
      {
        title: 'Community Impact',
        title_ar: 'الأثر المجتمعي',
        slug: 'community-impact',
        content: '<p>As a homegrown Iraqi company, we are deeply committed to the communities where we operate. We prioritize local hiring, support local suppliers, and contribute to community development initiatives in Basra. Our operations create direct and indirect employment for hundreds of Iraqi families.</p>',
        content_ar: '<p>كشركة عراقية محلية، نحن ملتزمون بشدة بالمجتمعات التي نعمل فيها.</p>',
        pillar: 'Social', publishedAt: new Date(),
      },
      {
        title: 'Responsible Production',
        title_ar: 'الإنتاج المسؤول',
        slug: 'responsible-production',
        content: '<p>We are committed to minimizing our environmental footprint through efficient resource use, waste reduction, and responsible sourcing. Our facilities implement energy-efficient technologies, water conservation measures, and recycling programs to reduce our environmental impact.</p>',
        content_ar: '<p>نحن ملتزمون بتقليل بصمتنا البيئية من خلال الاستخدام الفعال للموارد وتقليل النفايات.</p>',
        pillar: 'Environmental', publishedAt: new Date(),
      },
    ],
  });

  const existingSetting = await strapi.query('api::site-setting.site-setting').findOne();
  if (!existingSetting) {
    await strapi.query('api::site-setting.site-setting').create({
      data: {
        siteName: 'Fusteka Group',
        siteName_ar: 'مجموعة فستقة',
        siteDescription: 'A leading Iraqi FMCG company headquartered in Basra, specializing in ice cream, frozen food manufacturing, and distribution across Iraq.',
        contactEmail: 'info@fustekagroup.com',
        contactPhone: '+964 XXX XXX XXXX',
        address: 'Basra, Iraq',
        address_ar: 'البصرة، العراق',
        socialLinks: JSON.stringify({
          linkedin: 'https://linkedin.com/company/fustekagroup',
          facebook: 'https://facebook.com/fustekagroup',
          instagram: 'https://instagram.com/fustekagroup',
        }),
      },
    });
  }
}

module.exports = {
  async bootstrap({ strapi }) {
    await setupPublicPermissions(strapi);
    await seedContent(strapi);
  },
};
