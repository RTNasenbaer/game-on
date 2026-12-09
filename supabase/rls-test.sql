do $$
declare uid uuid; other uuid := gen_random_uuid(); res text := ''; n int;
begin
  select id into uid from auth.users where email like 'test.%@example.com' order by created_at desc limit 1;
  -- fremden Nutzer mit Tipp anlegen (als postgres)
  insert into auth.users(id, email, raw_user_meta_data, aud, role) values (other, 'other@example.com', '{"display_name":"Other"}', 'authenticated', 'authenticated');
  insert into public.tips(user_id, match_id, winner) values (other, 'R1-02', (select p1 from matches where id='R1-02'));
  update public.matches set start_time = now() - interval '1 minute' where id = 'R1-03';

  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  -- 1. Tipp auf gesperrtes Spiel
  begin insert into public.tips(user_id, match_id, winner) values (uid, 'R1-03', (select p1 from matches where id='R1-03')); res := res || '1 FAIL(locked insert ok) ';
  exception when others then res := res || '1 ok '; end;
  -- 2. Fremde Tipps auf offenes Spiel unsichtbar
  select count(*) into n from public.tips where user_id = other; res := res || case when n = 0 then '2 ok ' else '2 FAIL ' end;
  -- 3. Ungültiges Ergebnis
  begin insert into public.tips(user_id, match_id, winner, s1, s2) values (uid, 'R1-04', (select p1 from matches where id='R1-04'), 3, 3); res := res || '3 FAIL ';
  exception when others then res := res || '3 ok '; end;
  -- 4. Spiele ändern verboten
  begin update public.matches set s1 = 3 where id = 'R1-05'; get diagnostics n = row_count; res := res || case when n = 0 then '4 ok ' else '4 FAIL ' end;
  exception when others then res := res || '4 ok '; end;
  -- 5. Tipp für anderen Nutzer anlegen
  begin insert into public.tips(user_id, match_id, winner) values (other, 'R1-06', (select p1 from matches where id='R1-06')); res := res || '5 FAIL ';
  exception when others then res := res || '5 ok '; end;
  -- 6. Gültiger Tipp geht
  begin insert into public.tips(user_id, match_id, winner, s1, s2) values (uid, 'R1-07', (select p2 from matches where id='R1-07'), 1, 3); res := res || '6 ok ';
  exception when others then res := res || '6 FAIL(' || sqlerrm || ') '; end;
  raise exception 'RESULT: %', res;  -- rollt alles zurück
end $$;
