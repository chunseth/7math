begin;

alter table mentalist.rivals_answers
  add column review_question jsonb,
  add column review_input text,
  add constraint rivals_answers_review_pair check (
    (review_question is null and review_input is null)
    or (outcome = 'incorrect' and review_question is not null and review_input is not null
      and char_length(review_input) between 1 and 256)
  );

commit;
