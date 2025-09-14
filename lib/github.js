import {GitHub} from 'arctic';

const github = new GitHub({
  clientId: process.env.GITHUB_CLIENT_ID,
  clientSecret: process.env.GITHUB_CLIENT_SECRET,
  redirectUri: `${process.env.FRONTEND_URL}/login/callback`,
});

export default github;