-- Sample polls for a fresh project: today, the previous 4 days, and tomorrow (hidden until then).
do $$
declare pid bigint; d date := private.app_today();
begin
  insert into public.polls (question, kind, publish_on) values
    ('{"ru":"Вы бы переехали жить на Иссык-Куль круглый год?","en":"Would you move to Issyk-Kul all year round?"}', 'yes_no', d)
    returning id into pid;
  insert into public.poll_options (poll_id, label, position) values
    (pid, '{"ru":"Да","en":"Yes"}', 1), (pid, '{"ru":"Нет","en":"No"}', 2);

  insert into public.polls (question, kind, publish_on) values
    ('{"ru":"Лучшее время года в Кыргызстане?","en":"The best season in Kyrgyzstan?"}', 'choice', d - 1)
    returning id into pid;
  insert into public.poll_options (poll_id, label, position) values
    (pid, '{"ru":"Весна","en":"Spring"}', 1), (pid, '{"ru":"Лето","en":"Summer"}', 2),
    (pid, '{"ru":"Осень","en":"Autumn"}', 3), (pid, '{"ru":"Зима","en":"Winter"}', 4);

  insert into public.polls (question, kind, publish_on) values
    ('{"ru":"Насколько вам нравится математика? (1–5)","en":"How much do you like maths? (1–5)"}', 'scale', d - 2)
    returning id into pid;
  insert into public.poll_options (poll_id, label, position)
    select pid, jsonb_build_object('ru', n::text, 'en', n::text), n from generate_series(1, 5) n;

  insert into public.polls (question, kind, publish_on) values
    ('{"ru":"Вы пьёте кофе по утрам?","en":"Do you drink coffee in the morning?"}', 'yes_no', d - 3)
    returning id into pid;
  insert into public.poll_options (poll_id, label, position) values
    (pid, '{"ru":"Да","en":"Yes"}', 1), (pid, '{"ru":"Нет","en":"No"}', 2);

  insert into public.polls (question, kind, publish_on) values
    ('{"ru":"Какой виджет сделать следующим?","en":"Which widget should come next?"}', 'choice', d - 4)
    returning id into pid;
  insert into public.poll_options (poll_id, label, position) values
    (pid, '{"ru":"Игра про Иссык-Куль","en":"Issyk-Kul game"}', 1), (pid, '{"ru":"Форум","en":"Forum"}', 2),
    (pid, '{"ru":"Погода в горах","en":"Mountain weather"}', 3);

  insert into public.polls (question, kind, publish_on) values
    ('{"ru":"Завтрашний вопрос (скрыт до завтра)","en":"Tomorrow''s question (hidden until then)"}', 'yes_no', d + 1)
    returning id into pid;
  insert into public.poll_options (poll_id, label, position) values
    (pid, '{"ru":"Да","en":"Yes"}', 1), (pid, '{"ru":"Нет","en":"No"}', 2);
end $$;
