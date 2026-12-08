-- Seed more cities and pizzerias. Idempotent: safe to re-run.

INSERT INTO city (name)
SELECT v.name
FROM (VALUES
  ('Вінниця'),
  ('Запоріжжя'),
  ('Івано-Франківськ'),
  ('Полтава'),
  ('Тернопіль'),
  ('Ужгород'),
  ('Хмельницький'),
  ('Черкаси'),
  ('Чернівці'),
  ('Чернігів')
) AS v(name)
WHERE NOT EXISTS (SELECT 1 FROM city c WHERE c.name = v.name);

INSERT INTO pizzeria (city_id, address)
SELECT c.id, v.address
FROM city c
JOIN (VALUES
  ('Київ', 'вул. Хрещатик, 22'),
  ('Київ', 'просп. Перемоги, 45'),
  ('Київ', 'вул. Саксаганського, 120'),
  ('Львів', 'просп. Свободи, 12'),
  ('Львів', 'вул. Городоцька, 85'),
  ('Одеса', 'вул. Дерибасівська, 10'),
  ('Одеса', 'просп. Шевченка, 25'),
  ('Дніпро', 'просп. Дмитра Яворницького, 44'),
  ('Харків', 'вул. Сумська, 60'),
  ('Вінниця', 'вул. Соборна, 30'),
  ('Полтава', 'вул. Соборності, 28')
) AS v(city_name, address) ON c.name = v.city_name
WHERE NOT EXISTS (
  SELECT 1 FROM pizzeria p WHERE p.city_id = c.id AND p.address = v.address
);
