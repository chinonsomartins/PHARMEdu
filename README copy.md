# PharmEdu frontend

Run:
```bash
npm install
npm run dev
```
On PowerShell, if npm.ps1 is blocked:
```powershell
npm.cmd install
npm.cmd run dev
```

Routes: `/` welcome, `/login` sign-in, `/dashboard` demo dashboard.

The sign-in currently uses a temporary demo flow: any non-empty email and password proceed to the dashboard. It is not real authentication. Replace it with AWS Amplify Gen 2 / Cognito before production.
