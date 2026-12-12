import { markPostSeen } from './newposts';

// On a post page: the post read is no longer "nieuw" in the list on the homepage.
markPostSeen(location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`);
