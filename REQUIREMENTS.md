# Final exam requirement review

Reviewed against the supplied **Final Exam Project (CMSC335, Fall 2026)** PDF on December 13, 2026.

**The app meets the coding requirements. Submission readiness is still pending:** the required README submitter field, YouTube demo, live deployment functionality check, and class-specific confirmations must be completed. Passing checks does not guarantee a grade.

## Graded requirements

| Requirement | Weight | Finding | Evidence |
| --- | --- | --- | --- |
| Node.js, Express, and `express.Router()` | 45% | Verified | `server.js` creates the Express application and mounts `routes/recipes.js`, which uses `express.Router()` for search, random recipes, details, saving, retrieval, and deletion. `package.json` starts the app with Node.js. No PHP is used. |
| Store and retrieve MongoDB data using Mongoose | 14% | Verified against the configured database | `models/Recipe.js` defines the Mongoose model. Routes create, query, and delete documents in `device_recipes`. A live smoke test saved a complete recipe and retrieved it through both saved-list and saved-detail pages. The compound unique index was confirmed in MongoDB. |
| At least one form accepting user data | 8% | Verified | `views/index.ejs` contains a GET search form accepting the user's recipe query. Save and removal controls also submit POST forms. |
| CSS file using `background-color`, `color`, `font-size`, and a Google Font | 8% | Verified | `public/style.css` uses all three properties and the Nunito font. `views/partials/header.ejs` loads Google Fonts and the CSS file. The app serves the CSS successfully. |
| At least one API downloading online data | 20% | Verified; class-use approval remains to be confirmed | `mealApi.js` fetches actual recipe data from [TheMealDB](https://www.themealdb.com/api.php). Live random, search, and lookup requests returned recipe names, ingredients, and directions. If this API was used in class, instructor approval is required. |
| Online deployment | 5% | Render reports successful deployment; live functionality check pending | The supplied Render screenshot shows a successful deployment and MongoDB startup. Public URL: [Dinner Dice](https://dinner-dice-zedz.onrender.com). Verify search and MongoDB saving/retrieval on this URL. |

## Required README fields

Keep these seven fields at the top of the root `README.md`, in the assignment's format. Use clickable Markdown links or full URLs for the demo, API, and app.

| Field | Status |
| --- | --- |
| Submitted by: name and directory ID of the member uploading the zip | Missing |
| Group Members: every member's name and directory ID in parentheses | Present: Daniel Son (djson721), Ethan Jeong (ejeong1). |
| App Description: one or two lines | Present |
| YouTube Video Link | Missing. **The assignment says the project will not be graded without it.** |
| APIs: names and links | Present: TheMealDB |
| Contact Email | Present: djson721@terpmail.umd.edu and ejeong1@terpmail.umd.edu |
| Deployed App Link | Present: https://dinner-dice-zedz.onrender.com |

## Other assignment conditions

- Confirm this application is not an extension of a class project; the assignment gives such applications no credit.
- Confirm a separate/new MongoDB database user was created for this project. Successful connectivity cannot establish when a user was created or whether it is shared with another project.
- Confirm TheMealDB was not used in class examples/projects, or obtain the instructor's approval if it was.
- Groups may have up to four members. Submit only once per group, through the **Final Exam Project** submit server entry. Only the last submission is graded.
- Include the root `README.md`, dependency manifests, and all application source/assets in the zip. Exclude `node_modules`; the grader must be able to recreate it with `npm install`. Keep `.env` private and provide `.env.example` for configuration.
- Rebuild `Dinner-Dice.zip` whenever source or README information changes. The README includes the exact packaging command.
- After uploading, download the submitted archive and verify every required file is included. The assignment specifies a **12-point penalty** for missing files.
- The deadline is **Tuesday, December 15, 2026, at 11:55 PM**, with no late deadline. The assignment recommends submitting the day before.

## Verification performed

`npm test` passed all **8 tests**. These tests use mocked database/API operations to verify browser-specific storage, duplicate handling, reading saved recipes without the API, isolation between browsers, removal, and cookie requirements.

An additional live smoke test used the real TheMealDB API and the configured MongoDB database to verify:

- Home page, CSS, and logo return HTTP 200.
- Searching for Arrabiata returns a real recipe; random selection redirects to a recipe; recipe details render ingredients.
- Saving writes full ingredients and directions to MongoDB, and both saved-list and saved-detail pages retrieve the recipe.
- Saving twice produces one document and a duplicate redirect.
- Removal deletes the temporary saved recipe.
- An overlong search returns HTTP 400; invalid recipe IDs and unknown pages return HTTP 404.

The smoke test used a fresh random browser identifier and removed only that test list afterward. No existing saved lists were changed. These checks ran locally; they do not establish that a public deployment works.

The outdated submission archive was replaced with a fresh `Dinner-Dice.zip`. Its 21 files were checked against the current source, including the logo and all EJS partials; `.env`, `node_modules`, and `.git` are excluded. A separate extracted copy successfully ran `npm ci` and all **8 tests**, confirming that dependencies can be recreated from the submitted manifests. Rebuild the archive again after filling in the README fields.

The current local runtime is Node.js **20.17.0**, below the project's declared minimum of **20.19.0**. The tests passed on that runtime, but use the documented supported runtime for installation and deployment. The Render configuration pins Node.js **22.16.0**, which satisfies the declared minimum.
