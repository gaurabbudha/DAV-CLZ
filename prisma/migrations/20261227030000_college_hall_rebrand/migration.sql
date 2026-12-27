UPDATE "Category"
SET "name" = 'College Life',
    "slug" = 'college-life',
    "description" = regexp_replace("description", 'campus', 'college', 'gi')
WHERE "slug" = 'campus-life';

UPDATE "Category"
SET "description" = regexp_replace("description", 'campus', 'college', 'gi')
WHERE "description" ~* 'campus';

UPDATE "SiteSetting"
SET "value" = regexp_replace("value", 'campus', 'college', 'gi')
WHERE "value" ~* 'campus';
