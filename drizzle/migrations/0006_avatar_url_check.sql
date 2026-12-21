-- avatar_url is written straight from the browser; only our own image host may be referenced.
ALTER TABLE profiles ADD CONSTRAINT profiles_avatar_url_host CHECK (avatar_url IS NULL OR avatar_url LIKE 'https://image.featherweightfan.com/%');
