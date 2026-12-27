# Deploy (run by the AWS user holder)

```bash
git checkout develop && git pull
aws sts get-caller-identity          # check the account
aws amplifygen3 create --name pharmedu    # first time only
git diff amplify.jsonc               # if create changed it: git checkout amplify.jsonc
aws amplifygen3 deploy -e production
```

The deploy also applies the database migrations.

After the first deploy, put the live URL in place of
`https://REPLACE-WITH-LIVE-URL` in `amplify.jsonc`, then deploy again.

Check: `<live URL>/api/health` should return `{"ok":true}`.
