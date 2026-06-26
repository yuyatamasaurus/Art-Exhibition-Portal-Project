-- 初期タグデータ
INSERT INTO tags (name, slug) VALUES
  ('印象派', 'impressionism'),
  ('現代美術', 'contemporary'),
  ('日本画', 'nihonga'),
  ('写真', 'photography'),
  ('彫刻', 'sculpture'),
  ('版画', 'printmaking'),
  ('工芸', 'craft'),
  ('建築', 'architecture'),
  ('デザイン', 'design'),
  ('アニメ・マンガ', 'anime-manga'),
  ('古代・考古', 'ancient'),
  ('中世・近世', 'medieval'),
  ('近代絵画', 'modern-painting'),
  ('ルネサンス・バロック', 'renaissance-baroque'),
  ('アジア美術', 'asian-art'),
  ('西洋美術', 'western-art'),
  ('水墨画', 'ink-painting'),
  ('陶芸', 'ceramics'),
  ('ガラス工芸', 'glass-art'),
  ('テキスタイル', 'textile')
ON CONFLICT (slug) DO NOTHING;
