-- Run before the game starts, after assigning X1 and X2 in Guardian controls.
-- This revokes prior unused codes and pre-game sessions, then returns one code per role.
select *
from public.regenerate_x1_x2_access_codes();
