# ERPNext Whitelabel and Company Login (Before Login Company Selection)

This app has the following features:
- Before Login Company Selection
- Change App logo
- Change Favicon
- Change Splash Image
- Hide Help Menu
- Hide "powered by" text from the website
- Remove welcome page
- Update welcome blog post
- Adjust App logo size from Whitelabel setting page
- Update onboard steps to remove video and documentation link (Version 13)
- Manage Navbar Background color from Whitelabel setting
- Manage Custom Navbar Title and CSS for title from Whitelabel setting
- Change Login Page Title from Whitelabel Setting Page (https://github.com/bhavesh95863/whitelabel/issues/7)

## Installation Steps:

1. Clone the repository:
   bench get-app https://github.com/bhavesh95863/whitelabel

3. Install the app for a specific site:
   bench --site sitename install-app whitelabel

3. Migrate the database:
   bench  --site site_name migrate

4. Restart the bench:
   bench restart

5. Clear the cache:
   bench clear-cache


## Contributing
Contributions to the whitelable module are welcome! If you have ideas for improvements or new features, feel free to submit a pull request or open an issue on our GitHub repository.

## License
This project is licensed under the MIT License.


