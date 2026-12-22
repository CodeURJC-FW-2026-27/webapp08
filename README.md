# CarMe
**Fundamentos de la Web**  
**2º - Grado en Ingeniería del Software**  
**Proyecto 2026 – 2027**

## Development Team
| Name                           | Email                                          | Github Username                         |
|----------------------------------|------------------------------------------------|-----------------------------------------|
| **Raúl Martín Sánchez**          | [r.martinsa.2024@alumnos.urjc.es](mailto:r.martinsa.2024@alumnos.urjc.es) | [@raulmrtnsa](https://github.com/raulmrtnsa) |
| **Rodrigo Blazquez Barbacid** | [r.blazquez.2024@alumnos.urjc.es](mailto:r.blazquez.2024@alumnos.urjc.es) | [@RodrigoBlazquez](https://github.com/RodrigoBlazquez)   |
| **Daniel Villalón Muñoz**        | [d.villalon.2024@alumnos.urjc.es](mailto:d.villalon.2024@alumnos.urjc.es)   | [@DanielVM6](https://github.com/DanielVM6) |
| **Raul Garcia Piedra**        | [r.garciapi.2024@alumnos.urjc.es](mailto:r.garciapi.2024@alumnos.urjc.es)   | [@Raulgrp7](https://github.com/Raulgrp7) |


## Features 

### Entities
  
#### Main entity: Driver
Our idea is to have a page where drivers can sign up and display their public information. This will be the main section displayed in a grid format on the home page. When you select a driver, you will be able to view their specific details and the list of trips they have scheduled or completed.

**Attributes:**
- **ID** (ID)
- **Full Name** (name)
- **Autonomous comunity** (com)
- **Vehicle** (vehicle)
- **Rating** (rating) (1-5) 
- **Experience** (exp)
- **Availability** (available) (boolean)
- **Available Spots** (spots)

  
#### Secondary entity: Journey
Journeys associated with each driver. On a driver's detail page, a list of the trips they offer will be displayed.

**Attributes:**
- **Origin** (origin)
- **Destination** (dest)
- **Date and time** (date_time)
- **Price** (price)
- **Intercommunity** (inter) (boolean)

### Images
Each entity will have an associated image of the driver and the secondary entity will have an associated image of the city.

### Search bar

It consists of a text box in the header that allows the user to enter a text string. It is used to search for the name of the driver whose information we want to know.

### Filter

It consists on a button that filter the drivers that can be seen on the page depending on the category selected.

## Assignment 1 Documentation

➡ **Images (Screenshots)**
  -  Main Page (Driver grid)
  ![main 1](public/images_web/main_1.1.png)
  ![main 2](public/images_web/main_1.2.png)
  ![main 3](public/images_web/main_1.3.png)
  ![main 4](public/images_web/main_1.4.png)

  - Details Page (Driver and trip information)
  ![detail 1](public/images_web/detail_1.1.png)
  ![detail 1](public/images_web/detail_1.2.png)
  ![detail 1](public/images_web/detail_1.3.png)
  ![detail 1](public/images_web/detail_1.4.png)
  ![detail 1](public/images_web/detail_1.5.png)
  ![detail 1](public/images_web/detail_1.6.png)
  ![detail 1](public/images_web/detail_1.7.png)

  - New Item Page (Driver Registration Form)
  ![new_driver 1](public/images_web/new_driver_1.1.png)
  ![new_driver 1](public/images_web/new_driver_1.2.png)
  ![new_driver 1](public/images_web/new_driver_1.3.png)
  

  


➡ **Raúl Martín Sánchez**
-My primary contribution focused on the frontend development of the record creation module **(newdriver.html)**. I designed and implemented the user interface for data entry, structuring the form components. Additionally, I played a key role in the project's styling architecture, consolidating and refactoring CSS files to ensure a scalable design system and a consistent visual identity across the application.
- **Commits**:
  - [Creation of the form](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/7248a866844ed6f7f23d245aed284dc079725407)
  - [Changes in input types](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/7248a866844ed6f7f23d245aed284dc079725407)
  - [Content contribution for the style](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/41c898c8f43bc2469c9841cbe78a57e05b351aab)
  - [More style contributions](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/75b5b8321d3e67c863ab825615ce4bbb588350f5)
  - [Creation of HTML and CSS files and organization into folders](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/1321e602601eaa13c07bab5a001c24f0d506056f)
- **Files I have worked on:**
  - `nuevo_conductor.html`
  - `style.css`
  - `main.html`
  - `detail.html`

➡ **Rodrigo Blázquez Barbacid**
-During this project, I was responsible for integrating the Bootstrap framework into two of the three files (main.html and detail.html). I laid out the structural elements shared by the files: the header—which includes a navigation menu and a search bar—and the footer. Additionally, I refactored the HTML and CSS for main.html, applying Bootstrap's Grid System to arrange the cards into 1, 2, or 3 columns depending on the screen size.
- **Commits**:
  - [Implementation of the Grid System in main](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/7c5d04c81e38bb4f9d52a740bed6e3399fa73322)
  - [Bootstrap integration in detai](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/88d639a7a4f621f4a7aee5dbbffff6ffcef5a173)
  - [Adding a search bar to the header](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/10a3e78304f6b2502270386051f5946812e68253)
  - [Integration of header and footer into main](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/f819103270ef7988d9337c25895a306c3d7c9a3d)
  - [Integration of header and footer into detail](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/8c776a798bc9bc0602d54446bd0033a9ade9edfa)
- **Files I have worked on:**
  - `main.html`
  - `detail.html`
  - `newdriver.html`


➡ **Raúl García Piedra**
-For this project, I was responsible for the main page: displaying images of all the drivers, adding page titles and text, setting up redirects to the various other pages, implementing the "new item" button, and handling the icons and CSS styling for all classes used on the page. I also set up the initial Bootstrap grid to ensure the elements were positioned correctly.
- **Commits**:
  - [Images of drivers](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/edb5a8bc5a08a68639607b5cda3097891b30b629)
  - [Continuation of each conductor](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/f3ce89f90495d551747276aa2cadaeedf7e7221c)
  - [Image size correction](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/726bd55e4c4b58b1ae305f0a30403d72386811fa)
  - [Redirects and Bootstrap adaptation](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/43d04001664e625e6af1c35be69b1b67006f0f1d)
  - [Driver information](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/098c3e4fbe6985a220f7696d4d2f31bfa2290bef)
- **Files I have worked on:**
  - `main.html`
  - `style.css`

➡ **Daniel Villalón Muñoz**
-For this project, I was responsible for designing and developing the responsive web interface for the "CarMe" driver information system. My work included structuring the main driver profile section to clearly display key user details and creating a dynamic gallery to showcase scheduled trips. Additionally, I designed specific visual indicators to differentiate between local and intercommunity routes, and built a standardized form that allows users to easily register new trips on the platform.
- **Commits**:
  - [Start of deatil page](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/cec3ae92086c3379c4d5941edde041f29cf500d2)
  - [Tripsarea created using Format](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/9b311aa2d7f0712092554ceb7188a3e188f598a4)
  - [bootstrap responsive](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/e92495f7ccfe3795e7a998310dd00424fc7af022)
  - [form on detail page](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/59e53cc2ea35e7012eede31b3406dc5e1cb1eb28)
  - [driver info](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/d3d4d469bb6b20c5e7f8571ae8427e26da028ce3)
- **Files I have worked on:**
  - [1. detail.html](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/views/detail.html)
  - [2. style.css](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/public/style.css)
  - [3. newdriver.html](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/views/newdriver.html)
  - [4. main.html](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/views/main.html)
  
## Assignment 2 

➡ **Daniel Villalón Muñoz**
-For this phase of the project, I was responsible for implementing the full edit workflow and backend persistence for both drivers and scheduled trips in the "CarMe" web application. My work included creating pre-populated edit forms with Mustache, integrating server-side validation and MongoDB update operations, and connecting intermediate confirmation pages across all create, update, and delete actions without relying on standard redirects.
- **Commits**:
  - [Edit trip and other visual errors](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/021acf45c2dd5bf1f56156fc026321403e4f90cc)
  - [Add edit driver get](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/0e9fd0893a8be9bec2a9a6613fa2efbe64abba36)
  - [Add driver validation and new driver  post](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/8bf18b44d757edf35dc54c9aa5d253f54d5c58d5)
  - [Data validation in app.js and temporary loading of new drivers, logged to the console](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/f148fc955f6c6e6d9a8703e7cec11fe7ebe6a4bf)
  - [Initial installation of files (many subsequently modified)](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/9e233dfd68b6d548a344372ca1f174640398ec39)
- **Files I have worked on:**
  - [1. router.js](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/src/router.js)
  - [2. app.js](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/src/app.js)
  - [3. newdriver.html](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/views/newdriver.html)
  - [4. detail.html](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/views/detail.html)
  - [5. editTrip.html](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/views/editTrip.html)

➡ **Raúl Martín Sánchez**
-For this phase of the project, I was responsible for the backend foundation of the application: setting up the Express server and router, the MongoDB connection and the data-access layer (board.js), including paging, name filtering and the initial data loading (load_data.js and the JSON files with sample drivers and trips). I also converted the detail page to Mustache to render each driver's trips dynamically, and implemented the creation of new trips (secondary entity) with both front-end and server-side validation.
- **Commits**:
  - [Router creation, package.json fixes and database connection logic](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/30443c3d5103cde1e1e4136c0e95a5d6647ab3d7)
  - [Pagination, sample drivers loaded from the DB and correct MongoDB connection](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/73eb7dcbddab1afb49ab25c7de2bc2e1209aa6ae)
  - [Filter by name](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/3bc082954488fdce969b8e7ea600a6c5e8e556b0)
  - [Creation of board and loaddata](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/07641bd81851f105c1740aee7d9772b1de7e3c52)
  - [MongoDB connection and operations in board.js](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/0045e66cb6ce639760f3d614db4b7dfe1166436d)
  - [More sample data for trips](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/e23c590dda6b59aadb5cf1acdf2c4865c8f69fdb)
  - [detail.html with Mustache for the secondary entities](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/e2011356d8abe830f83a00a0a332c75a34d90ce4)
  - [Function to add a new trip (secondary entity)](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/3f79c38de27fe7889168c47e51040d478c29ac81)
  - [Front-end validation of the form](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/cd8ab4f35b5d557831fa3181a8a4495c1d0686c7)
  - [Add-trip route and back-end validation of the form](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/6c9ab29ed8c210bbd91446d94ec6f445c3e1660d)
- **Files I have worked on:**
  - `router.js`
  - `app.js`
  - `board.js`
  - `load_data.js`
  - `data.json`



➡ **Raúl García Piedra**
-For this assignment, I handled the database connection and Express configuration, ensuring everything functions correctly. I designed the core functions for interacting with MongoDB, integrated Mustache into the main page, and fixed parsing errors in the `load_data` file. I also incorporated new image files for the trips, correctly linking each one so they display properly—including the video—and implemented router functions, such as the ability to delete the main entity. Furthermore, I established the overall architecture for the project, creating the necessary files to properly separate functional responsibilities. I ensured that all pages are correctly linked and that the entire application compiles successfully, transforming the static version from the previous assignment into a dynamic one.


- **Commits**:
  - [Images of the secondary entity showed](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/5ae0b693f963486e26ac68ca9c0e46dc396ecd0f)
  - [Redistribution of the arquitecture](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/c50fa2e3c311e17105c11516a22f7addcc15137a)
  - [Connection to mongoDB](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/1633c47935d70802fc527cece734683b8830c235)
  - [Images of data.json](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/12144fbdd488d2e08161e89b7daf326287e77df4)
  - [Images router to show](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/87389c19320c08d491ee3306a44e78df6690e9da)
  
- **Files I have worked on:**
  - `router.js`
  - `app.js`
  - `board.js`
  - `load_data.js`
  - `data.json`
  - `main.html`

➡ **Rodrigo Blázquez Barbacid**
-For this phase of the project, I was responsible for template modularization and the backend deletion logic for the secondary entity (Trips). My work included extracting repetitive HTML code into reusable Mustache partials (header and footer) and designing a universal, dynamic template (confirmation.html) to handle all success and error confirmations. Additionally, I implemented the delete functionality for the secondary entity, ensuring proper removal from the MongoDB database and correctly routing the action through the intermediate dynamic message pages.

**Commits**:
  - [Finish confirmation](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/fb818b7631a601495d383b81fcbbceeefdba9157)
  - [Delete trip](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/5fe3ddae75d19b7db27fb1346d88a3db321ed21b)
  - [Delete driver](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/efd5aade6b184f7e122d75ef125a013a3cfb6005)
  - [Adding trip function to board](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/11ec2f9d6f62a7498139b480ed6f44ac0dbdc89c)
  - [Adjustments when editing](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/0764ac0559bf39d91847a611294380ecd5b18cf1)

  - **Files I have worked on:**
  - `router.js`
  - `confirmation.html`
  - `board.js`
  - `detail.html`

#### Video
https://youtu.be/_vWRWs9w6as

## Assignment 3

➡ **Raúl Martín Sánchez**
-For this phase of the project, I was responsible for the client-side infrastructure that the AJAX features rely on, and for several of those features. I created `client.js` with a shared modal for success and error messages, a loading spinner and an `apiRequest` helper that wraps `fetch` and shows feedback to the user. I replaced the main page pagination with infinite scroll, adding a `GET /api/drivers` JSON endpoint and a reusable `driverCard` Mustache partial so the server and the client render driver cards the same way. I also implemented driver and trip deletion with AJAX from the detail page, so the page updates without a full reload. Finally, I addressed the review comments from the previous assignment (P23, P24 and P25): I translated the remaining Spanish identifiers to English, removed leftovers from the class examples, merged trip creation and editing into a single handler with a shared form partial, served all uploaded images from a single route and moved static assets to `public/`.
- **Commits**:
  - [Add shared modal and loading spinner with client.js](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/563e4af53af77f3549d3bd36da3d0bed50b5a1ee)
  - [Add apiRequest helper to client.js](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/8d4856c4b79fc4947d4100e1bcc99546a12d6453)
  - [Add GET /api/drivers and driverCard partial for infinite scroll](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/6c3813bf67ff9be6df9b5a26e7fd57f6b19c9950)
  - [Replace main page pagination with infinite scroll](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/f72c82a530db8704e5ef97a553fb888c794a5c46)
  - [Delete drivers with AJAX from the detail page](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/b61bebfee44b096c13910f36ad611633ef3cf485)
  - [Delete trips with AJAX from the detail page](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/01d3b4fc72001bcb04ce3dc76d09db5a64fe2f35)
  - [Fix review comments P23, P24 and P25](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/a71373ad49cd6446a5d00fa7d95d3c86b82a04ca)
- **Files I have worked on:**
  - `client.js`
  - `router.js`
  - `board.js`
  - `main.html`
  - `detail.html`
  - `driverCard.html`
  - `footer.html`
  - `style.css`

➡ **Rodrigo Blázquez Barbacid** 
- For this phase of the project, I migrated driver creation and editing to AJAX without full reloads, reusing the same route and form view. On the server side, I adapted POST /newdriver to return JSON responses instead of confirmation.html and used deleteUploadedImage to remove old or unused files from uploads/ when requests fail or images are replaced or removed. On the client side, I implemented initDriverForm in client.js using FormData, the shared apiRequest helper, the error modal, and a 500 ms loading spinner. I also prepared hooks for validation (validateDriverForm) and image removal (removeImage). Finally, I updated newdriver.html, detail.html and driverCard.html to connect the form and handle drivers without an image.
- **Commits**:
  - [Adapt newdriver to JSON and delete old images on edit](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/f5eca60f838c0518914b5fb8913d70acaaa26efe)
  - [add AJAX submission for create and edit driver form](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/6fd2cfa6fba1d112dfb1dc3bb372cc564035acb0)
  - [fix button "guardar" and add visible spinner to create/edit form](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/5fd6596cd662e396b413e6ec913513df4bebad6e)
  - [extract submitForm and modified detail and driverCard for no image cases](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/cdae9b34b16caa614d69e625de9756d15ed0dbf1)
- **Files I have worked on:**
  - router.js
  - client.js
  - newdriver.html
  - detail.html
  - driverCard.html

➡ **Daniel Villalón Muñoz**
- For this phase of the project, I was responsible for implementing client-side validations and image management across both drivers and scheduled trips in the "CarMe" web application. My work included building a reusable Bootstrap validation module covering both live and submit checks, adding an AJAX endpoint to prevent duplicate driver names in real time, and developing a drag-and-drop image picker with live previews and removal support. I also integrated safe image deletion on the server for both drivers and trips, ensuring that removed or replaced files are cleaned up properly and that entries without images render cleanly in the interface.
- **Commits**:
  - [Add live form validation for trip and driver forms, including image picker enhancements](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/3092d450c4f4cd38c099fe53e5724ec9c421c569)
  - [Add form validation and AJAX checks for driver name uniqueness in create/edit form](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/e95e5e43c45ac5d27ce140fdb1e47d45540d63bf)
  - [Enhance trip image handling: conditionally display images and manage old image deletion logic](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/9cb148e91bdc831f0f2cb56f5a26f74685edca4a)
  - [Add AJAX endpoint to check for existing driver names during editing](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/249cf33ed15cc35df0102618d9f044d1b5d64f1d)
  - [Refactor trip image handling: replace oldImage with keptImage for clarity](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/615091e5bdeebb6ad673a743b721dae31245b68a)

- **Files I have worked on:**
  - [client.js](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/public/js/client.js)
  - [newdriver.html](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/views/newdriver.html)
  - [router.js](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/src/router.js)
  - [detail.html](https://github.com/CodeURJC-FW-2026-27/webapp08/blob/main/views/detail.html)


  ➡ **Raúl García Piedra**
- In this part of the project, I was responsible for implementing the addition and editing of secondary "trips" elements using AJAX, allowing these actions to be performed without reloading the page. I also configured a section of the page to dynamically display an editing form, eliminating the need to navigate to a different page. Furthermore, I overhauled how errors and confirmation messages are presented; I replaced the original, separate page used for these notifications with Bootstrap-based messages displayed directly within the current page.
- **Commits**:
  - [Add secondary entity via AJAX and generate edit form](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/1c3c9180782d04e1d6444b32308643bf4cc41eba)
  - [edit driver details](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/2a64be30d652a233055164116736015a313d47fc)
  - [Latest developments in travel publishing]https://github.com/CodeURJC-FW-2026-27/webapp08/commit/d68eb654d653fd58d22a7305016938ecacc5ba73)
  - [Deletion of editTrip.html and confirmation messages](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/565638434ec6fae5a562c3fb66ab09823cc9d5e8)
  - [Confirmation messages when creating/editing a driver](https://github.com/CodeURJC-FW-2026-27/webapp08/commit/64ca57d23eea196f8b9b21a6074870e8b1f5cba7)
- **Files I have worked on:**
  - client.js
  - router.js
  - detail.html
  - confirmation.html
  - editTrip.html

  #### Video
  https://youtu.be/IY8q4sMh2yI
