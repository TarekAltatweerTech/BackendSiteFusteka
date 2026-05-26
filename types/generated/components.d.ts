import type { Schema, Struct } from '@strapi/strapi';

export interface HomeAbout extends Struct.ComponentSchema {
  collectionName: 'components_home_abouts';
  info: {
    displayName: 'Section About';
    icon: 'info-circle';
  };
  attributes: {
    enabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    image: Schema.Attribute.Media<'images'>;
    text: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Headquartered in Basra, Iraq, Fusteka Group is a leading FMCG company with over 20 years of excellence in ice cream production, frozen food manufacturing, and distribution. We combine international quality standards with deep local expertise to serve consumers across Iraq.'>;
    text_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u0645\u062C\u0645\u0648\u0639\u0629 \u0641\u0633\u062A\u0642\u0629\u060C \u0648\u0645\u0642\u0631\u0647\u0627 \u0641\u064A \u0627\u0644\u0628\u0635\u0631\u0629\u060C \u0627\u0644\u0639\u0631\u0627\u0642\u060C \u0647\u064A \u0634\u0631\u0643\u0629 \u0631\u0627\u0626\u062F\u0629 \u0641\u064A \u0645\u062C\u0627\u0644 \u0627\u0644\u0633\u0644\u0639 \u0627\u0644\u0627\u0633\u062A\u0647\u0644\u0627\u0643\u064A\u0629 \u0633\u0631\u064A\u0639\u0629 \u0627\u0644\u062D\u0631\u0643\u0629 \u0645\u0639 \u0623\u0643\u062B\u0631 \u0645\u0646 20 \u0639\u0627\u0645\u0627\u064B \u0645\u0646 \u0627\u0644\u062A\u0645\u064A\u0632 \u0641\u064A \u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0622\u064A\u0633 \u0643\u0631\u064A\u0645 \u0648\u062A\u0635\u0646\u064A\u0639 \u0627\u0644\u0623\u063A\u0630\u064A\u0629 \u0627\u0644\u0645\u062C\u0645\u062F\u0629 \u0648\u0627\u0644\u062A\u0648\u0632\u064A\u0639.'>;
    title: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'About Fusteka Group'>;
    title_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0639\u0646 \u0645\u062C\u0645\u0648\u0639\u0629 \u0641\u0633\u062A\u0642\u0629'>;
  };
}

export interface HomeBrands extends Struct.ComponentSchema {
  collectionName: 'components_home_brands';
  info: {
    displayName: 'Section Brands';
    icon: 'shop';
  };
  attributes: {
    enabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    text: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Discover our portfolio of premium brands that define quality and innovation in the Iraqi market.'>;
    text_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u0627\u0643\u062A\u0634\u0641 \u0645\u062C\u0645\u0648\u0639\u0629 \u0639\u0644\u0627\u0645\u0627\u062A\u0646\u0627 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629 \u0627\u0644\u0645\u062A\u0645\u064A\u0632\u0629 \u0627\u0644\u062A\u064A \u062A\u062D\u062F\u062F \u0627\u0644\u062C\u0648\u062F\u0629 \u0648\u0627\u0644\u0627\u0628\u062A\u0643\u0627\u0631 \u0641\u064A \u0627\u0644\u0633\u0648\u0642 \u0627\u0644\u0639\u0631\u0627\u0642\u064A.'>;
    title: Schema.Attribute.String & Schema.Attribute.DefaultTo<'Our Brands'>;
    title_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0639\u0644\u0627\u0645\u0627\u062A\u0646\u0627 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629'>;
  };
}

export interface HomeCapabilities extends Struct.ComponentSchema {
  collectionName: 'components_home_capabilities';
  info: {
    displayName: 'Section Capabilities';
    icon: 'cog';
  };
  attributes: {
    enabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    text: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'End-to-end expertise across manufacturing, quality assurance, supply chain, and innovation.'>;
    text_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u062E\u0628\u0631\u0629 \u0634\u0627\u0645\u0644\u0629 \u0641\u064A \u0627\u0644\u062A\u0635\u0646\u064A\u0639 \u0648\u0636\u0645\u0627\u0646 \u0627\u0644\u062C\u0648\u062F\u0629 \u0648\u0633\u0644\u0633\u0644\u0629 \u0627\u0644\u062A\u0648\u0631\u064A\u062F \u0648\u0627\u0644\u0627\u0628\u062A\u0643\u0627\u0631.'>;
    title: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Our Capabilities'>;
    title_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0625\u0645\u0643\u0627\u0646\u064A\u0627\u062A\u0646\u0627'>;
  };
}

export interface HomeCta extends Struct.ComponentSchema {
  collectionName: 'components_home_ctas';
  info: {
    displayName: 'Section CTA';
    icon: 'phone';
  };
  attributes: {
    badge: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Partner With Us'>;
    badge_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0634\u0627\u0631\u0643 \u0645\u0639\u0646\u0627'>;
    enabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    text: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'We welcome distributor partnerships, retail collaborations, and business inquiries.'>;
    text_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u0646\u0631\u062D\u0628 \u0628\u0634\u0631\u0627\u0643\u0627\u062A \u0627\u0644\u062A\u0648\u0632\u064A\u0639 \u0648\u0627\u0644\u062A\u0639\u0627\u0648\u0646 \u0627\u0644\u062A\u062C\u0627\u0631\u064A \u0648\u0627\u0644\u0627\u0633\u062A\u0641\u0633\u0627\u0631\u0627\u062A \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629.'>;
    title: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Ready to Partner with a Leading Iraqi FMCG Platform?'>;
    title_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u0647\u0644 \u0623\u0646\u062A \u0645\u0633\u062A\u0639\u062F \u0644\u0644\u0634\u0631\u0627\u0643\u0629 \u0645\u0639 \u0645\u0646\u0635\u0629 \u0639\u0631\u0627\u0642\u064A\u0629 \u0631\u0627\u0626\u062F\u0629 \u0641\u064A \u0627\u0644\u0633\u0644\u0639 \u0627\u0644\u0627\u0633\u062A\u0647\u0644\u0627\u0643\u064A\u0629\u061F'>;
  };
}

export interface HomeHero extends Struct.ComponentSchema {
  collectionName: 'components_home_heroes';
  info: {
    displayName: 'Section Hero';
    icon: 'star';
  };
  attributes: {
    badge: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'FMCG Excellence in Iraq'>;
    badge_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0627\u0644\u062A\u0645\u064A\u0632 \u0641\u064A \u0627\u0644\u0633\u0644\u0639 \u0627\u0644\u0627\u0633\u062A\u0647\u0644\u0627\u0643\u064A\u0629 \u0641\u064A \u0627\u0644\u0639\u0631\u0627\u0642'>;
    ctaLabel1: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Explore Our Brands'>;
    ctaLabel1_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0627\u0633\u062A\u0643\u0634\u0641 \u0639\u0644\u0627\u0645\u0627\u062A\u0646\u0627 \u0627\u0644\u062A\u062C\u0627\u0631\u064A\u0629'>;
    ctaLabel2: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Our Capabilities'>;
    ctaLabel2_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0625\u0645\u0643\u0627\u0646\u064A\u0627\u062A\u0646\u0627'>;
    enabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    image: Schema.Attribute.Media<'images'>;
    stats: Schema.Attribute.Component<'home.hero-stat', true>;
    subtitle: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'International quality, local expertise, scalable growth.'>;
    subtitle_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u062C\u0648\u062F\u0629 \u0639\u0627\u0644\u0645\u064A\u0629\u060C \u062E\u0628\u0631\u0629 \u0645\u062D\u0644\u064A\u0629\u060C \u0646\u0645\u0648 \u0642\u0627\u0628\u0644 \u0644\u0644\u062A\u0648\u0633\u0639.'>;
    title: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Building a Leading FMCG Platform from Iraq to the Region'>;
    title_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u0628\u0646\u0627\u0621 \u0645\u0646\u0635\u0629 \u0631\u0627\u0626\u062F\u0629 \u0644\u0644\u0633\u0644\u0639 \u0627\u0644\u0627\u0633\u062A\u0647\u0644\u0627\u0643\u064A\u0629 \u0645\u0646 \u0627\u0644\u0639\u0631\u0627\u0642 \u0625\u0644\u0649 \u0627\u0644\u0645\u0646\u0637\u0642\u0629'>;
  };
}

export interface HomeHeroStat extends Struct.ComponentSchema {
  collectionName: 'components_home_hero_stats';
  info: {
    displayName: 'Hero Stat';
    icon: 'chartBar';
  };
  attributes: {
    label: Schema.Attribute.String & Schema.Attribute.Required;
    label_ar: Schema.Attribute.String;
    value: Schema.Attribute.String & Schema.Attribute.Required;
  };
}

export interface HomeNewsSection extends Struct.ComponentSchema {
  collectionName: 'components_home_news_sections';
  info: {
    displayName: 'Section News';
    icon: 'newspaper';
  };
  attributes: {
    enabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    subtitle: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Stay informed with the latest updates, press releases, and industry insights from Fusteka Group.'>;
    subtitle_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u0627\u0628\u0642 \u0639\u0644\u0649 \u0627\u0637\u0644\u0627\u0639 \u0628\u0623\u062D\u062F\u062B \u0627\u0644\u062A\u062D\u062F\u064A\u062B\u0627\u062A \u0648\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0635\u062D\u0641\u064A\u0629 \u0648\u0627\u0644\u0631\u0624\u0649 \u0645\u0646 \u0645\u062C\u0645\u0648\u0639\u0629 \u0641\u0633\u062A\u0642\u0629.'>;
    title: Schema.Attribute.String & Schema.Attribute.DefaultTo<'Latest News'>;
    title_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0622\u062E\u0631 \u0627\u0644\u0623\u062E\u0628\u0627\u0631'>;
  };
}

export interface HomeSusPillar extends Struct.ComponentSchema {
  collectionName: 'components_home_sus_pillars';
  info: {
    displayName: 'Sustainability Pillar';
    icon: 'leaf';
  };
  attributes: {
    title: Schema.Attribute.String & Schema.Attribute.Required;
    title_ar: Schema.Attribute.String;
  };
}

export interface HomeSustainability extends Struct.ComponentSchema {
  collectionName: 'components_home_sustainabilities';
  info: {
    displayName: 'Section Sustainability';
    icon: 'leaf';
  };
  attributes: {
    enabled: Schema.Attribute.Boolean & Schema.Attribute.DefaultTo<true>;
    pillars: Schema.Attribute.Component<'home.sus-pillar', true>;
    text: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'Our commitment to ethical operations, community impact, and responsible production in Iraq.'>;
    text_ar: Schema.Attribute.Text &
      Schema.Attribute.DefaultTo<'\u0627\u0644\u062A\u0632\u0627\u0645\u0646\u0627 \u0628\u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0623\u062E\u0644\u0627\u0642\u064A\u0629 \u0648\u0627\u0644\u0623\u062B\u0631 \u0627\u0644\u0645\u062C\u062A\u0645\u0639\u064A \u0648\u0627\u0644\u0625\u0646\u062A\u0627\u062C \u0627\u0644\u0645\u0633\u0624\u0648\u0644 \u0641\u064A \u0627\u0644\u0639\u0631\u0627\u0642.'>;
    title: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'Sustainability'>;
    title_ar: Schema.Attribute.String &
      Schema.Attribute.DefaultTo<'\u0627\u0644\u0627\u0633\u062A\u062F\u0627\u0645\u0629'>;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'home.about': HomeAbout;
      'home.brands': HomeBrands;
      'home.capabilities': HomeCapabilities;
      'home.cta': HomeCta;
      'home.hero': HomeHero;
      'home.hero-stat': HomeHeroStat;
      'home.news-section': HomeNewsSection;
      'home.sus-pillar': HomeSusPillar;
      'home.sustainability': HomeSustainability;
    }
  }
}
