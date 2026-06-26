-- =====================
-- サンプルデータ（美術館・展覧会）
-- =====================

-- 美術館
INSERT INTO museums (id, name, name_kana, prefecture, city, address, url) VALUES
  ('11111111-0000-0000-0000-000000000001', '東京国立博物館', 'とうきょうこくりつはくぶつかん', '東京', '台東区', '東京都台東区上野公園13-9', 'https://www.tnm.jp'),
  ('11111111-0000-0000-0000-000000000002', '国立西洋美術館', 'こくりつせいようびじゅつかん', '東京', '台東区', '東京都台東区上野公園7-7', 'https://www.nmwa.go.jp'),
  ('11111111-0000-0000-0000-000000000003', '森美術館', 'もりびじゅつかん', '東京', '港区', '東京都港区六本木6-10-1 六本木ヒルズ森タワー53F', 'https://www.mori.art.museum'),
  ('11111111-0000-0000-0000-000000000004', '東京都現代美術館', 'とうきょうとげんだいびじゅつかん', '東京', '江東区', '東京都江東区三好4-1-1', 'https://www.mot-art-museum.jp'),
  ('11111111-0000-0000-0000-000000000005', '京都国立博物館', 'きょうとこくりつはくぶつかん', '京都', '東山区', '京都府京都市東山区茶屋町527', 'https://www.kyohaku.go.jp'),
  ('11111111-0000-0000-0000-000000000006', '大阪中之島美術館', 'おおさかなかのしまびじゅつかん', '大阪', '北区', '大阪府大阪市北区中之島4-3-1', 'https://nakka-art.jp'),
  ('11111111-0000-0000-0000-000000000007', '金沢21世紀美術館', 'かなざわにじゅういっせいきびじゅつかん', '石川', '金沢市', '石川県金沢市広坂1-2-1', 'https://www.kanazawa21.jp'),
  ('11111111-0000-0000-0000-000000000008', '兵庫県立美術館', 'ひょうごけんりつびじゅつかん', '兵庫', '神戸市', '兵庫県神戸市中央区脇浜海岸通1-1-1', 'https://www.artm.pref.hyogo.jp')
ON CONFLICT (id) DO NOTHING;

-- 展覧会
INSERT INTO exhibitions (id, museum_id, title, title_sub, description, start_date, end_date, admission_info, admission_fee_adult, official_url, poster_image_url, status) VALUES

  -- 開催中
  ('22222222-0000-0000-0000-000000000001',
   '11111111-0000-0000-0000-000000000001',
   '特別展「本阿弥光悦の大宇宙」',
   NULL,
   '書・絵画・陶芸・蒔絵など多様な分野で活躍した本阿弥光悦（1558–1637）。その全貌に迫る大規模な回顧展。国宝・重要文化財を含む約250件を一堂に展示。',
   '2026-01-21', '2026-07-06',
   '一般2,100円 / 大学生1,300円 / 高校生900円 / 中学生以下無料',
   2100,
   'https://www.tnm.jp',
   NULL,
   'ongoing'),

  ('22222222-0000-0000-0000-000000000002',
   '11111111-0000-0000-0000-000000000002',
   'ここは未来のアーティストたちが眠る部屋となりえてきたか？',
   '国立西洋美術館65年目の自己点検',
   '国立西洋美術館の開館65周年を記念し、所蔵作品を出発点に「美術館とは何か」を問い直す展覧会。松浦寿夫、小沢剛、田中功起ら現代作家が参加。',
   '2026-03-12', '2026-06-09',
   '一般1,800円 / 大学生1,200円 / 高校生600円',
   1800,
   'https://www.nmwa.go.jp',
   NULL,
   'ended'),

  ('22222222-0000-0000-0000-000000000003',
   '11111111-0000-0000-0000-000000000003',
   'マーク・ロスコ展',
   '内なる光を求めて',
   '色彩の巨匠マーク・ロスコ（1903–1970）の大規模な回顧展。初期の具象作品から晩年の「マルチフォーム」まで、70点以上の作品で構成。',
   '2026-04-26', '2026-09-28',
   '一般2,200円 / 大学生・専門学校生1,700円 / 高校生1,200円',
   2200,
   'https://www.mori.art.museum',
   NULL,
   'ongoing'),

  ('22222222-0000-0000-0000-000000000004',
   '11111111-0000-0000-0000-000000000004',
   'クリスチャン・ボルタンスキー 記憶の記念碑',
   NULL,
   '記憶・死・アイデンティティをテーマに活動したフランスの現代美術家ボルタンスキーの回顧展。インスタレーション作品を中心に構成。',
   '2026-03-29', '2026-07-07',
   '一般1,800円 / 大学生・高校生1,300円',
   1800,
   'https://www.mot-art-museum.jp',
   NULL,
   'ongoing'),

  ('22222222-0000-0000-0000-000000000005',
   '11111111-0000-0000-0000-000000000005',
   '特別展「源氏物語」',
   '王朝文化の華',
   '紫式部が描いた王朝世界を、絵画・工芸・文書など150件で紐解く。国宝「源氏物語絵巻」（複製）も展示予定。',
   '2026-05-23', '2026-07-27',
   '一般1,700円 / 大学生1,000円 / 高校生500円',
   1700,
   'https://www.kyohaku.go.jp',
   NULL,
   'ongoing'),

  ('22222222-0000-0000-0000-000000000006',
   '11111111-0000-0000-0000-000000000006',
   'モネ 睡蓮のとき',
   NULL,
   'クロード・モネの晩年の傑作「睡蓮」シリーズを中心に、光と水の表現を追った展覧会。パリ・オランジュリー美術館の協力作品を含む約80点。',
   '2026-06-07', '2026-09-06',
   '一般2,000円 / 大学生・高校生1,400円 / 中学生以下無料',
   2000,
   'https://nakka-art.jp',
   NULL,
   'ongoing'),

  -- 開催予定
  ('22222222-0000-0000-0000-000000000007',
   '11111111-0000-0000-0000-000000000001',
   '特別展「はにわ」',
   NULL,
   '古墳時代の人々が作った「はにわ（埴輪）」に焦点を当てた特別展。全国の有名はにわが東京に大集合。',
   '2026-10-11', '2026-12-08',
   '一般2,100円 / 大学生1,300円 / 高校生900円',
   2100,
   'https://www.tnm.jp',
   NULL,
   'upcoming'),

  ('22222222-0000-0000-0000-000000000008',
   '11111111-0000-0000-0000-000000000007',
   '建築家 坂茂展',
   '紙管から始まる建築の革命',
   '紙管を使った独創的な建築で知られる坂茂（ばん しげる）の活動を振り返る展覧会。難民支援から災害復興まで、人道支援としての建築を紹介。',
   '2026-07-19', '2026-11-03',
   '一般1,500円 / 大学生・高校生600円 / 中学生以下無料',
   1500,
   'https://www.kanazawa21.jp',
   NULL,
   'upcoming'),

  ('22222222-0000-0000-0000-000000000009',
   '11111111-0000-0000-0000-000000000008',
   'ルーベンスとフランドル絵画展',
   NULL,
   '17世紀フランドル絵画の巨匠ルーベンスをはじめ、ヴァン・ダイク、ヨルダーンスらの作品約60点を展示。',
   '2026-07-05', '2026-09-07',
   '一般1,800円 / 大学生1,200円 / 高校生700円',
   1800,
   'https://www.artm.pref.hyogo.jp',
   NULL,
   'upcoming'),

  -- 終了
  ('22222222-0000-0000-0000-000000000010',
   '11111111-0000-0000-0000-000000000002',
   '自然と人のダイアローグ',
   'フリードリヒ、モネ、ゴッホからリヒターまで',
   'ドイツ・エッセンのフォルクヴァング美術館との共同企画。風景画の変遷を19世紀から現代まで辿る。',
   '2022-06-04', '2022-10-16',
   '一般1,900円',
   1900,
   'https://www.nmwa.go.jp',
   NULL,
   'ended')

ON CONFLICT (id) DO NOTHING;


-- 展覧会タグの紐付け
-- タグIDを確認してから挿入（タグは seed_tags.sql で登録済み前提）
INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000001', id FROM tags WHERE slug = 'craft'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000001', id FROM tags WHERE slug = 'nihonga'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000002', id FROM tags WHERE slug = 'contemporary'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000003', id FROM tags WHERE slug = 'western-art'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000003', id FROM tags WHERE slug = 'modern-painting'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000004', id FROM tags WHERE slug = 'contemporary'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000005', id FROM tags WHERE slug = 'nihonga'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000005', id FROM tags WHERE slug = 'medieval'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000006', id FROM tags WHERE slug = 'impressionism'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000006', id FROM tags WHERE slug = 'western-art'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000007', id FROM tags WHERE slug = 'ancient'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000008', id FROM tags WHERE slug = 'architecture'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000009', id FROM tags WHERE slug = 'renaissance-baroque'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000009', id FROM tags WHERE slug = 'western-art'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000010', id FROM tags WHERE slug = 'impressionism'
ON CONFLICT DO NOTHING;

INSERT INTO exhibition_tags (exhibition_id, tag_id)
SELECT '22222222-0000-0000-0000-000000000010', id FROM tags WHERE slug = 'modern-painting'
ON CONFLICT DO NOTHING;
