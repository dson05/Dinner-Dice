Submitted by: TO ADD — submitter name (directory ID)  
Group Members: Daniel Son (djson721), Ethan Jeong (ejeong1)\
App Description: Dinner Dice finds recipes by name or at random and saves them for later.  
YouTube Video Link: TO ADD — paste the YouTube demo link here  
APIs: [TheMealDB](https://www.themealdb.com/api.php)  
Contact Email: Daniel Son ([djson721@terpmail.umd.edu](mailto:djson721@terpmail.umd.edu)), Ethan Jeong ([ejeong1@terpmail.umd.edu](mailto:ejeong1@terpmail.umd.edu))\
Deployed App Link: [Dinner Dice](https://dinner-dice-zedz.onrender.com)

## Submission status

The coding requirements were verified against `Final Exam Project.pdf` on December 13, 2026. See [REQUIREMENTS.md](REQUIREMENTS.md) for the requirement-by-requirement review and test results.

**Finish the required fields above before submitting. The assignment says projects without a YouTube demo will not be graded.** The deployed app needs a final search/save test; the new database user and class API/originality conditions also need confirmation. The deadline is **Tuesday, December 15, 2026, at 11:55 PM**, with no late deadline.

## Running locally

1. Install Node.js 20.19 or newer (Node 22 recommended) and run `npm install` in this folder.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` in `.env` to your MongoDB connection string. The example works if MongoDB is installed and running locally.
4. Run `npm start` and open [http://localhost:3000](http://localhost:3000).

For MongoDB Atlas, create a **new database user for this project**, as required by the assignment. Give that user read/write access to the `dinner_dice` database, allow your app's IP in Atlas Network Access, and use a connection string like this:

```text
mongodb+srv://USERNAME:PASSWORD@YOUR-CLUSTER.mongodb.net/dinner_dice
```

Replace the example values with your own. URL-encode special characters in the password. Keep `.env` private and out of your GitHub repository and submission zip.

## How to use it

- Click **Find a random recipe**, or search by a recipe name such as "pasta".
- Open a recipe to see its ingredients and directions.
- Click **Save recipe** to save a recipe.
- Open **Saved recipes**, then click **View recipe** to read one again. Click the **Saved** bookmark button to unsave it.

Each browser has its own saved list, identified by a random, anonymous HTTP-only cookie. There are no accounts, names, or sign-in. Recipes are stored and retrieved through Mongoose in MongoDB's `device_recipes` collection, scoped to that cookie. A recipe can only be saved once per browser list. Saving from search keeps the search results open and shows a Saved button. Saved recipe pages read ingredients and directions from MongoDB without calling TheMealDB again.

This is browser-specific storage on the server, not local-only storage. Clearing cookies or using another browser starts a separate list. The cookie lasts one year and renews when the app is used. Legacy shared recipes stay in the old collection and are not displayed in these lists.

The project uses Node/Express, `express.Router()`, Mongoose/MongoDB storage and retrieval, a search form, a CSS file with Google Fonts, and TheMealDB API. Deploy the app online to meet the deployment requirement.

TheMealDB's educational key `1` is included in the API URL; no separate recipe API key is needed. If your class has already used this API, get the instructor's approval before submitting, as the assignment requires.

## Deploying on Render

1. Push the project to a GitHub repository without `.env` or `node_modules`.
2. In Render, create a new Web Service connected to that repository.
3. Use `npm ci` as the build command and `npm start` as the start command. Choose Node 22 or newer. A `render.yaml` is also included for a Blueprint deployment.
4. Add `MONGODB_URI` as an environment variable using your Atlas connection string, and allow the deployment's outbound IP addresses in Atlas Network Access.
5. Deploy, test saving and opening a recipe on the live app, and add the live URL above.

References: [Render Express deployment](https://render.com/docs/deploy-node-express-app), [Mongoose](https://mongoosejs.com/docs/).

## Before submitting

- Fill in the directory IDs, submitter, contact email, video link, and deployed app link above.
- Confirm that the app is not an extension of a class project, that MongoDB uses a new project database user, and that TheMealDB was not used in class or has instructor approval.
- Record a YouTube demo showing a random recipe, search, recipe details, saving, reopening a saved recipe after refreshing the saved list, and removal. Narration is optional. Make sure the grader can open the video link.
- Test the deployed app's search and save/retrieve flow, and make sure the grader can open its link.
- Rebuild the zip after updating the README. Run the following from the project root to create a fresh archive containing the current source, logo, tests, and documentation. This leaves `.env` and `node_modules` out of the submission:

  ```sh
  python3 - <<'PY'
  from pathlib import Path
  from zipfile import ZipFile, ZIP_DEFLATED

  entries = [
      'README.md', 'REQUIREMENTS.md', 'package.json', 'package-lock.json',
      '.env.example', '.gitignore', 'server.js', 'mealApi.js', 'render.yaml',
      'models', 'routes', 'views', 'public', 'test',
  ]
  with ZipFile('Dinner-Dice.zip', 'w', ZIP_DEFLATED) as archive:
      for entry in entries:
          path = Path(entry)
          files = sorted(path.rglob('*')) if path.is_dir() else [path]
          for file in files:
              if file.is_file() and file.name != '.DS_Store':
                  archive.write(file, file.as_posix())
  PY
  ```

- Have one group member upload `Dinner-Dice.zip` to the **Final Exam Project** submit server entry, then download the submission and check its contents. The assignment specifies a 12-point penalty for missing files and grades only the last submission.
