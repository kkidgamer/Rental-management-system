The main risk is building a technically complete platform that has too few genuine, available houses to attract tenants. [Likely] We should therefore design the software and the property-acquisition operation together.

I'm treating this as a real product we intend to build, test with actual users and potentially commercialize across Kenya—not just a university project.

Below is the proposed product requirements document (PRD) and development blueprint.

# **House-hunting platform — Product requirements document**

Product specification v1.0

MVP

# **House-hunting platform**

Kenya · Rental discovery marketplace · Web application

| Attribute        | Decision                               |
| ---------------- | -------------------------------------- |
| Target market    | Students and general public            |
| Initial market   | One university town                    |
| Long-term market | All 47 Kenyan counties                 |
| Advertisers      | Landlords, agents, authorized managers |
| Verification     | Online and physical                    |
| Tenant access    | Free                                   |
| Initial platform | Responsive web application             |
| Revenue          | Featured listings and subscriptions    |
| Backend          | Node.js + Express                      |
| Frontend         | React                                  |
| Database         | PostgreSQL                             |

## **1. Product vision**

**Mission:** Make finding rental accommodation in Kenya easier, safer and more transparent by connecting people looking for houses with legitimate property advertisers.

The platform should solve five problems:

1. Difficulty finding available houses.
2. Inaccurate or outdated property advertisements.
3. Difficulty comparing properties.
4. Fraudulent property advertisements.
5. Unnecessary travel to inspect unsuitable properties.

### **Product objectives**

- Give tenants access to reliable rental information.
- Allow advertisers to manage multiple rental properties.
- Establish a practical property verification process.
- Make searching and comparing houses straightforward.
- Create a sustainable revenue model.
- Build a platform that can expand geographically without redesigning its architecture.

## **2. User roles and permissions**

The platform will have five main user roles.

| Role             | Main responsibilities                                 |
| ---------------- | ----------------------------------------------------- |
| Tenant           | Search, save, inquire and report listings             |
| Landlord         | Advertise and manage owned properties                 |
| Agent            | Advertise properties they are authorized to represent |
| Property manager | Manage properties on behalf of owners                 |
| Administrator    | Verify, moderate and manage the platform              |

There will also be an internal operational role:

**Field verifier:** A person authorized by the platform to physically inspect properties and submit verification reports.

A field verifier should not automatically receive administrator privileges.

### **Permission model**

| Feature               | Tenant | Advertiser | Admin |
| --------------------- | ------ | ---------- | ----- |
| Search houses         | Yes    | Yes        | Yes   |
| View property details | Yes    | Yes        | Yes   |
| Save properties       | Yes    | Yes        | Yes   |
| Add properties        | No     | Yes        | Yes   |
| Edit own listings     | No     | Yes        | Yes   |
| Manage inquiries      | No     | Yes        | Yes   |
| Submit verification   | No     | No         | Yes   |
| Approve listings      | No     | No         | Yes   |
| Suspend accounts      | No     | No         | Yes   |

Agents and property managers must have authorization linked to the properties they advertise.

# **3. Functional requirements**

This is the core of the MVP.

## **Module 1: Authentication and account management**

MVP requirement

Users must be able to register and log in.

### **Registration**

Tenant registration:

- Full name.
- Phone number.
- Email (optional initially).
- Password.
- Account type.

Advertiser registration:

- Full name or business name.
- Phone number.
- Email.
- Password.
- Advertiser category.
- County and operating town.

For landlords, agents and managers, collect the additional verification information appropriate to their category.

### **Requirements**

- Password hashing.
- Phone number normalization for Kenyan numbers.
- Secure login.
- Password reset.
- Account activation.
- Role-based authorization.
- Session or token management.
- Account suspension.

**Acceptance criteria:** A tenant cannot access landlord management functions simply by changing a frontend URL or API request.

## **Module 2: Property management**

MVP requirement

This is the advertiser's primary module.

[PropertyPro – Property Management, Property listing, Tenant Portal & Rental Software by neurolightstudio](https://images.openai.com/static-rsc-4/yLfMwoPJnjiifItS64ZzDEyc95PF_z0jCuPqN6jUblAvvKI_Abdf2FauF6ol438Yp50BmWXmXV-REY1Wt0CdiKlQr_gBbESwpR4r86vduOnr3D60MO-CTkyr1ieO8SRR8cwwamtnAMh2kNzhL-dCbaNRg47gTta-_lnrWwRkeHo?purpose=inline)

[codecanyon.net](https://codecanyon.net/item/propertypro-property-tenant-management-software-nextjs-mongodb/60300696?utm_source=chatgpt.com)

### **Property registration form**

| Field                | Type               |
| -------------------- | ------------------ |
| Property title       | Text               |
| Property description | Text               |
| County               | Selection          |
| Town                 | Selection          |
| Estate/neighbourhood | Text               |
| Property type        | Selection          |
| Monthly rent         | Numeric            |
| Deposit              | Numeric            |
| Number of bedrooms   | Numeric            |
| Bathrooms            | Numeric            |
| Furnished            | Boolean            |
| Water availability   | Selection          |
| Electricity          | Selection          |
| Security             | Selection          |
| Amenities            | Multiple selection |
| Photos               | Multiple uploads   |
| Availability         | Selection          |
| Contact details      | Advertiser profile |

### **Property types**

- Single room.
- Bedsitter.
- Studio.
- One-bedroom.
- Two-bedroom.
- Three-bedroom.
- Four-bedroom or larger.
- Shared accommodation.
- Standalone house.

### **Important architectural decision: Properties versus units**

A landlord may own one apartment building with 20 bedsitters.

We should distinguish:

- **Property:** The physical building or residential complex.
- **Unit:** An individual rentable accommodation within that property.

**Example: Sunrise Apartments**

**Property**

1 building

Kakamega Town

Unit A01 — Bedsitter

Available

Unit A02 — Bedsitter

Available

Unit A03 — Bedsitter

Occupied

Unit A04 — One-bedroom

Available

One property record, multiple independently managed units.

This will make the system much more useful to agents and property managers.

### **Listing lifecycle**

A listing should have these statuses:

- Draft.
- Pending approval.
- Published.
- Rejected.
- Occupied.
- Unavailable.
- Expired.
- Suspended.

An advertiser must not be able to publish a listing that has not passed the required approval process.

## **Module 3: House discovery and search**

MVP requirement

[Real Estate Platform by Suhayel Ahmed Nasim on Dribbble](https://images.openai.com/static-rsc-4/lcOl0JTwlamXGLXyJyl_pTe6ek8UgXMA2A0BAX_RfxzZAacdLE186eW39bpKgFmaRGc9GuhGLyzIcGHDlfin5pMuz4Ja_ezOTCqEI0OCsukVW7-3dJlM3Pd6Atool1ZMimOgG4vGWso9mt6W98UlgRvMnYJ8_YvGXqQQYy6V4SM?purpose=inline)

[dribbble.com](https://dribbble.com/shots/14041945-Real-Estate-Platform?utm_source=chatgpt.com)

This is the most important tenant-facing module.

### **Search filters**

| Filter        | Description                    |
| ------------- | ------------------------------ |
| County        | Select county                  |
| Town          | Select town                    |
| Estate        | Search neighbourhood           |
| Minimum rent  | Lowest budget                  |
| Maximum rent  | Highest budget                 |
| Property type | Bedsitter, apartment, etc.     |
| Bedrooms      | Number of bedrooms             |
| Bathrooms     | Number of bathrooms            |
| Furnished     | Yes/no                         |
| Amenities     | Water, parking, security, etc. |
| Availability  | Available only                 |

### **Sorting**

- Recently added.
- Lowest rent.
- Highest rent.
- Recently confirmed availability.

### **Search result cards**

Each property card should show:

- Main photograph.
- Property title.
- Location.
- Monthly rent.
- Property type.
- Number of bedrooms.
- Availability.
- Advertiser verification status.
- Last availability confirmation.

### **Property detail page**

[Real Estate Property Listing Web App by Ronas IT | UI/UX Team on Dribbble](https://images.openai.com/static-rsc-4/zpRfUHApYR2DmYjXvBWONyJYAIP8J9ynchgKl2w6-FmN3143LsLttKAKsGh5_BsLLCs8ZCRQmLKiS_Ha4cBGQIZoHWvV-Io7XovAejE_6C5AXI7eBZUcr69c6JquxF9srqD8tKX4pyMnmS6LV8owaArxojU0-X0N-UvWTK6LdC8?purpose=inline)

[dribbble.com](https://dribbble.com/shots/26100537-Real-Estate-Property-Listing-Web-App?utm_source=chatgpt.com)

The page should display:

1. Photograph gallery.
2. Property description.
3. Rental price.
4. Deposit.
5. Location.
6. Amenities.
7. Availability.
8. Verification information.
9. Advertiser details.
10. Contact and inquiry options.

**Acceptance criteria:** A tenant should be able to find a suitable house using location, price and property type without creating an account.

I would keep basic property browsing publicly accessible.

## **Module 4: Landlord and advertiser dashboard**

MVP requirement

The dashboard should include:

**My properties**

# **12**

Example managed properties

**Available units**

# **8**

Example availability

**Inquiries**

# **24**

Example inquiry count

**Pending listings**

# **2**

Example awaiting approval

### **Dashboard functionality**

- Create a property.
- Add and remove units.
- Upload and manage photos.
- Edit rental prices.
- Update availability.
- View inquiries.
- Respond to prospective tenants.
- Request physical verification.
- Promote listings.
- View subscription information.

Agents and property managers should be able to manage multiple properties under one account, provided they have authorization.

## **Module 5: Verification system**

Core differentiator

This needs to be more than a green tick beside a property.

### **Advertiser verification**

**Stage 1: Phone verification**

- OTP verification.
- Confirm contact number.
- Record verification timestamp.

**Stage 2: Identity verification**

- Collect relevant identity information.
- Review the advertiser's identity evidence.
- Restrict access to sensitive documents.

**Stage 3: Authorization verification**

Different advertiser categories require different evidence.

| Advertiser       | Evidence                                                |
| ---------------- | ------------------------------------------------------- |
| Landlord         | Ownership evidence or other credible proof of authority |
| Agent            | Owner authorization or agency mandate                   |
| Property manager | Management agreement or authorization                   |

Do not assume that an identity document establishes property ownership.

### **Physical verification**

A field verifier should be able to:

1. Receive a property verification request.
2. Visit the property.
3. Confirm that the property exists.
4. Check the property's advertised characteristics.
5. Confirm the advertiser's authority where reasonably possible.
6. Take supporting photographs with appropriate permission.
7. Submit a verification report.
8. Recommend approval or rejection.

An administrator makes the final decision.

### **Verification labels**

**Phone confirmed**

Verified

The advertiser controls the confirmed phone number.

**Identity checked**

Checked

Advertiser identity evidence was reviewed.

**Authorization checked**

Checked

Evidence of authority to advertise the property was reviewed.

**Physical inspection**

Inspected

The physical property was visited and specified details checked.

Each verification must have a date, verifier, result and scope.

**Availability freshness rule:**

- Advertisers are asked to reconfirm availability every 14 days.
- After 14 days without confirmation, mark availability as unconfirmed.
- After 30 days without confirmation, automatically remove the listing from normal search results until reconfirmed.

Physical inspection is not a permanent guarantee that a house remains available or that no fraud can occur.

## **Module 6: Tenant housing requests**

MVP requirement

This is a feature I would include because it changes the platform from a passive directory into a matching marketplace.

A tenant can publish a request.

Example:

**Accommodation wanted**

Active request

# **Bedsitter**

Kakamega Town

| Requirement  | Preference   |
| ------------ | ------------ |
| Maximum rent | KSh 7,000    |
| Deposit      | Flexible     |
| Water        | Required     |
| Security     | Preferred    |
| Move-in      | January 2027 |

Example tenant request, not a real listing.

### **Workflow**

1. Tenant submits a housing request.
2. System stores the search requirements.
3. Matching advertisers can discover suitable requests.
4. Advertisers contact interested tenants through the platform.
5. Tenant can mark the request fulfilled or close it.

For the MVP, matching can use ordinary database queries. We do not need artificial intelligence.

## **Module 7: Inquiry and communication**

MVP requirement

Tenants should be able to:

- Send an inquiry.
- Ask whether a unit is available.
- Request viewing arrangements.
- Express interest.
- View previous inquiries.

Advertisers should be able to:

- View inquiries.
- Respond.
- Mark inquiries as resolved.
- Record whether a viewing was arranged.

WhatsApp integration can initially use a click-to-chat link.

We should not build a full messaging infrastructure in the first release.

## **Module 8: Administration**

MVP requirement

[RentOut - Multivendor Property Hosting Platform by wStacks | CodeCanyon](https://images.openai.com/static-rsc-4/-1ofnLpiNmBlXQ6EDg-ocQZTkqsBsol4jRYXIyNczGjPB10j8GGoYQwHQgpCxCMSKbrEeOEmnM0ixKVvyfPyfyWvYBOIx4CDAOHn_LTQR6VViu0BMbjggubQyZnXfSbt1VHcSElK8kBAUEv3MVrP8qt_bJMqV-aqQXvONCJV4GU?purpose=inline)

[codecanyon.net](https://codecanyon.net/item/rentout-multivendor-property-hosting-platform/49899679?utm_source=chatgpt.com)

The administrator needs a central control panel.

| Feature                 | Description                              |
| ----------------------- | ---------------------------------------- |
| User management         | Search, suspend and review users         |
| Listing moderation      | Approve, reject and suspend listings     |
| Advertiser verification | Review documents and evidence            |
| Property verification   | Assign and review inspections            |
| Duplicate detection     | Identify potentially duplicated listings |
| Complaint management    | Investigate reported properties          |
| Activity monitoring     | Monitor platform activity                |
| Revenue management      | View promotions and subscriptions        |

The administrator should have an audit trail for important actions.

# **4. Business model — finalized**

[Likely] Free basic listings provide the best initial acquisition strategy because the platform has not yet demonstrated sufficient tenant demand to justify mandatory advertiser fees.

### **Pricing structure**

These are proposed test prices.

| Product                    | Price           |
| -------------------------- | --------------- |
| Tenant account             | Free            |
| Basic landlord listing     | Free            |
| Basic agent account        | Free            |
| Basic property management  | Free initially  |
| Featured listing — 7 days  | KSh 200         |
| Featured listing — 30 days | KSh 500         |
| Agent Starter              | KSh 1,000/month |
| Agent Professional         | KSh 2,500/month |

### **Subscription differences**

| Feature                    | Free  | Starter | Professional |
| -------------------------- | ----- | ------- | ------------ |
| Managed properties         | 3     | 15      | 50           |
| Property listings          | Yes   | Yes     | Yes          |
| Inquiry management         | Basic | Yes     | Yes          |
| Performance reports        | No    | Basic   | Advanced     |
| Multiple staff accounts    | No    | No      | Yes          |
| Featured listing discounts | No    | No      | Yes          |

The property limits are proposed package rules, not technical limitations.

### **Future revenue opportunities**

After the MVP establishes demand:

- Moving companies.
- Cleaning services.
- Internet installation.
- Furniture and appliances.
- Property management software.
- Paid property inspection services.

I would keep these outside the first development cycle.

# **5. Technical architecture**

## **Recommended technology stack**

The stack will be:

Layer	Technology
Frontend	React + Vite (JavaScript)
Routing / data fetching	React Router, TanStack Query
Styling	Tailwind CSS
Maps	Leaflet (react-leaflet) with OpenStreetMap data
Map tiles	Third-party tile provider such as MapTiler or Stadia (not OSM's public tile servers)
Geocoding	Nominatim, with results cached in the database
Backend	Node.js + Express (JavaScript, ES modules)
Validation	Zod on all request bodies and query params
Database	PostgreSQL + PostGIS
Database access	Knex.js (keep it)
Authentication	JWT access tokens (short-lived) + rotating refresh tokens in httpOnly cookies, argon2 password hashing
Authorization	Roles in the token: seeker, lister, admin
Image storage	Cloudinary, with upload size limits and transformation URLs for thumbnails
Security	helmet, CORS allowlist, express-rate-limit on auth and search
Logging	pino (structured logs)
Listing contact	WhatsApp deep link (assumption)
Linting / formatting	ESLint, Prettier
Testing	Vitest, Supertest
API documentation	OpenAPI generated from Zod schemas (zod-to-openapi) with Swagger UI
Version control / CI	Git, GitHub, GitHub Actions

This aligns with your existing React and Node.js development experience and your previous PostgreSQL scheduling application.&#x20;

## **System architecture**

\#chatgpt-mermaid-\_r_lh\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_lh\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_lh\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_lh\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_lh\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lh\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_lh\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_lh\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_lh\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_lh\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_lh\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_lh\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_lh\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_lh\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_lh\_ p{margin:0;}#chatgpt-mermaid-\_r_lh\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lh\_ .cluster-label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lh\_ .cluster-label span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lh\_ .cluster-label span p{background-color:transparent;}#chatgpt-mermaid-\_r_lh\_ .label text,#chatgpt-mermaid-\_r_lh\_ span{fill:rgb(237, 237, 237);color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lh\_ .node rect,#chatgpt-mermaid-\_r_lh\_ .node circle,#chatgpt-mermaid-\_r_lh\_ .node ellipse,#chatgpt-mermaid-\_r_lh\_ .node polygon,#chatgpt-mermaid-\_r_lh\_ .node path{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_lh\_ .rough-node .label text,#chatgpt-mermaid-\_r_lh\_ .node .label text,#chatgpt-mermaid-\_r_lh\_ .image-shape .label,#chatgpt-mermaid-\_r_lh\_ .icon-shape .label{text-anchor:middle;}#chatgpt-mermaid-\_r_lh\_ .node .katex path{fill:#000;stroke:#000;stroke-width:1px;}#chatgpt-mermaid-\_r_lh\_ .rough-node .label,#chatgpt-mermaid-\_r_lh\_ .node .label,#chatgpt-mermaid-\_r_lh\_ .image-shape .label,#chatgpt-mermaid-\_r_lh\_ .icon-shape .label{text-align:center;}#chatgpt-mermaid-\_r_lh\_ .node.clickable{cursor:pointer;}#chatgpt-mermaid-\_r_lh\_ .root .anchor path{fill:rgb(175, 175, 175)!important;stroke-width:0;stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_lh\_ .arrowheadPath{fill:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_lh\_ .edgePath .path{stroke:rgb(175, 175, 175);stroke-width:1px;}#chatgpt-mermaid-\_r_lh\_ .flowchart-link{stroke:rgb(175, 175, 175);fill:none;}#chatgpt-mermaid-\_r_lh\_ .edgeLabel{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_lh\_ .edgeLabel p{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_lh\_ .edgeLabel rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_lh\_ .labelBkg{background-color:rgba(0, 0, 0, 0.5);}#chatgpt-mermaid-\_r_lh\_ .cluster rect{fill:rgb(48, 48, 48);stroke:rgba(255, 255, 255, 0.15);stroke-width:1px;}#chatgpt-mermaid-\_r_lh\_ .cluster text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lh\_ .cluster span{color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lh\_ div.mermaidTooltip{position:absolute;text-align:center;max-width:200px;padding:2px;font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:12px;background:rgb(48, 48, 48);border:1px solid rgba(255, 255, 255, 0.15);border-radius:2px;pointer-events:none;z-index:100;}#chatgpt-mermaid-\_r_lh\_ .flowchartTitleText{text-anchor:middle;font-size:18px;fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lh\_ rect.text{fill:none;stroke-width:0;}#chatgpt-mermaid-\_r_lh\_ .icon-shape,#chatgpt-mermaid-\_r_lh\_ .image-shape{background-color:rgb(0, 0, 0);text-align:center;}#chatgpt-mermaid-\_r_lh\_ .icon-shape p,#chatgpt-mermaid-\_r_lh\_ .image-shape p{background-color:rgb(0, 0, 0);padding:2px;}#chatgpt-mermaid-\_r_lh\_ .icon-shape .label rect,#chatgpt-mermaid-\_r_lh\_ .image-shape .label rect{opacity:0.5;background-color:rgb(0, 0, 0);fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_lh\_ .label-icon{display:inline-block;height:1em;overflow:visible;vertical-align:-0.125em;}#chatgpt-mermaid-\_r_lh\_ .node .label-icon path{fill:currentColor;stroke:revert;stroke-width:revert;}#chatgpt-mermaid-\_r_lh\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_lh\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_lh\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_lh\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_lh\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lh\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_lh\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lh\_ .node text{font-size:14px;font-weight:600;letter-spacing:normal;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_lh\_ .edgeLabels text{font-size:13px;font-weight:600;letter-spacing:-0.08px;fill:rgb(153, 206, 255);}#chatgpt-mermaid-\_r_lh\_ .node tspan[font-weight="normal"],#chatgpt-mermaid-\_r_lh\_ .edgeLabels tspan[font-weight="normal"]{font-weight:600;}#chatgpt-mermaid-\_r_lh\_ .edgeLabel .label rect{opacity:1;rx:13px;ry:13px;fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-width:1px;}#chatgpt-mermaid-\_r_lh\_ .node rect,#chatgpt-mermaid-\_r_lh\_ .node circle,#chatgpt-mermaid-\_r_lh\_ .node ellipse,#chatgpt-mermaid-\_r_lh\_ .node polygon,#chatgpt-mermaid-\_r_lh\_ .node path{fill:rgb(0, 40, 77);stroke:rgba(255, 255, 255, 0.1);stroke-width:1px;}#chatgpt-mermaid-\_r_lh\_ .node rect{rx:16px;ry:16px;}#chatgpt-mermaid-\_r_lh\_ .mermaid-decision .label-container{fill:rgb(0, 14, 26);stroke:rgb(26, 62, 95);stroke-dasharray:2,2;}#chatgpt-mermaid-\_r_lh\_ .edgePaths .flowchart-link{stroke:rgb(175, 175, 175);stroke-width:1px;stroke-linecap:round;stroke-linejoin:round;}#chatgpt-mermaid-\_r_lh\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_lh\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}TenantReact FrontendLandlord / AgentAdministratorField VerifierExpress REST APIAuthentication and RBACProperty ManagementSearch EngineVerification ServiceInquiry ServicePostgreSQLCloudinaryOpenStreetMapAudit LogsNotifications

### **Backend module structure**

I recommend a modular monolith rather than microservices.

This means one backend application with clearly separated business modules.

```
backend/
├── src/
│   ├── config/
│   ├── database/
│   ├── middleware/
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── advertisers/
│   │   ├── properties/
│   │   ├── units/
│   │   ├── locations/
│   │   ├── search/
│   │   ├── inquiries/
│   │   ├── housing-requests/
│   │   ├── verification/
│   │   ├── subscriptions/
│   │   ├── reports/
│   │   └── admin/
│   ├── services/
│   ├── utils/
│   └── app.js
├── migrations/
├── seeds/
└── tests/
```

### **Frontend structure**

```
frontend/
├── src/
│   ├── components/
│   ├── layouts/
│   ├── pages/
│   │   ├── public/
│   │   ├── tenant/
│   │   ├── advertiser/
│   │   ├── verifier/
│   │   └── admin/
│   ├── features/
│   ├── hooks/
│   ├── services/
│   ├── context/
│   ├── routes/
│   └── utils/
```

# **6. Database design**

The following is the initial relational database design.

\#chatgpt-mermaid-\_r_lq\_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(237, 237, 237);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-\_r_lq\_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_lq\_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-\_r_lq\_ .error-icon{fill:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_lq\_ .error-text{fill:rgb(237, 237, 237);stroke:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lq\_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-\_r_lq\_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-\_r_lq\_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-\_r_lq\_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-\_r_lq\_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-\_r_lq\_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-\_r_lq\_ .marker{fill:rgb(175, 175, 175);stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_lq\_ .marker.cross{stroke:rgb(175, 175, 175);}#chatgpt-mermaid-\_r_lq\_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-\_r_lq\_ p{margin:0;}#chatgpt-mermaid-\_r_lq\_ .entityBox{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_lq\_ .relationshipLabelBox{fill:rgb(48, 48, 48);opacity:0.7;background-color:rgb(48, 48, 48);}#chatgpt-mermaid-\_r_lq\_ .relationshipLabelBox rect{opacity:0.5;}#chatgpt-mermaid-\_r_lq\_ .labelBkg{background-color:rgba(48, 48, 48, 0.5);}#chatgpt-mermaid-\_r_lq\_ .edgeLabel{background-color:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_lq\_ .edgeLabel .label rect{fill:rgb(0, 0, 0);}#chatgpt-mermaid-\_r_lq\_ .edgeLabel .label text{fill:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lq\_ .edgeLabel .label{fill:rgb(31, 78, 148);font-size:14px;}#chatgpt-mermaid-\_r_lq\_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(237, 237, 237);}#chatgpt-mermaid-\_r_lq\_ .edge-pattern-dashed{stroke-dasharray:8,8;}#chatgpt-mermaid-\_r_lq\_ .node rect,#chatgpt-mermaid-\_r_lq\_ .node circle,#chatgpt-mermaid-\_r_lq\_ .node ellipse,#chatgpt-mermaid-\_r_lq\_ .node polygon{fill:rgb(9, 23, 44);stroke:rgb(31, 78, 148);stroke-width:1px;}#chatgpt-mermaid-\_r_lq\_ .relationshipLine{stroke:rgb(175, 175, 175);stroke-width:1px;fill:none;}#chatgpt-mermaid-\_r_lq\_ .marker{fill:none!important;stroke:rgb(175, 175, 175)!important;stroke-width:1;}#chatgpt-mermaid-\_r_lq\_ [data-look=neo].labelBkg{background-color:rgba(48, 48, 48, 0.5);}#chatgpt-mermaid-\_r_lq\_ .node .neo-node{stroke:rgb(31, 78, 148);}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].node rect,#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].cluster rect,#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-\_r_lq\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-\_r_lq\_-gradient);stroke-width:1px;}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].node .neo-line path{stroke:rgb(31, 78, 148);filter:none;}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-\_r_lq\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-\_r_lq\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lq\_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-\_r_lq\_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-\_r_lq\_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}USERSADVERTISER_PROFILESPROPERTIESINQUIRIESHOUSING_REQUESTSUNITSPROPERTY_IMAGESLOCATIONSVERIFICATION_RECORDSSAVED_PROPERTIESSUBSCRIPTIONSREPORTShasowns_or_managescreatescreatescontainshaslocated_inreceivesinspectedperformssavessavedpurchasessubmitsreceives

### **Core tables**

| Table                | Important fields                                   |
| -------------------- | -------------------------------------------------- |
| users                | id, name, phone, email, password_hash, status      |
| advertiser_profiles  | user_id, advertiser_type, verification_status      |
| locations            | id, county, town, estate                           |
| properties           | id, advertiser_id, location_id, title, description |
| units                | id, property_id, type, rent, deposit, availability |
| property_images      | id, property_id, unit_id, image_url                |
| amenities            | id, name                                           |
| property_amenities   | property_id, amenity_id                            |
| inquiries            | id, tenant_id, unit_id, message, status            |
| housing_requests     | id, tenant_id, location_id, budget, requirements   |
| verification_records | id, subject_id, verifier_id, type, result, date    |
| saved_properties     | user_id, property_id                               |
| subscriptions        | id, user_id, plan_id, status                       |
| reports              | id, reporter_id, property_id, reason, status       |
| audit_logs           | id, actor_id, action, entity_type, entity_id       |

Additional tables will support agent-to-property authorization, document records, payments and subscription history.

### **Important database rules**

1. A property can have multiple units.
2. A unit belongs to one property.
3. Each unit has its own availability status.
4. An advertiser can manage multiple properties.
5. An agent's authority must be recorded for each property they advertise.
6. A verification record must identify who performed the check.
7. Historical verification records should not be silently overwritten.
8. Price and availability changes should be recorded in an audit history.

# **7. API requirements**

The backend will expose REST endpoints.

Proposed endpoint structure:

| Method | Endpoint                         | Purpose                 |
| ------ | -------------------------------- | ----------------------- |
| POST   | `/api/auth/register`             | Register                |
| POST   | `/api/auth/login`                | Login                   |
| GET    | `/api/properties`                | Search listings         |
| GET    | `/api/properties/:id`            | Property details        |
| POST   | `/api/properties`                | Create property         |
| PATCH  | `/api/properties/:id`            | Update property         |
| DELETE | `/api/properties/:id`            | Archive property        |
| POST   | `/api/properties/:id/units`      | Add unit                |
| PATCH  | `/api/units/:id/availability`    | Update availability     |
| POST   | `/api/inquiries`                 | Submit inquiry          |
| GET    | `/api/inquiries/mine`            | View inquiries          |
| POST   | `/api/housing-requests`          | Publish housing request |
| GET    | `/api/housing-requests`          | Find matching requests  |
| POST   | `/api/verification/request`      | Request verification    |
| GET    | `/api/admin/listings/pending`    | Review pending listings |
| PATCH  | `/api/admin/listings/:id/review` | Approve/reject listing  |
| POST   | `/api/reports`                   | Report listing          |

Every endpoint must enforce server-side authorization and validate its inputs.

# **8. Non-functional requirements**

These are requirements that determine the platform's reliability, security and usability.

| Area           | Requirement                                                           |
| -------------- | --------------------------------------------------------------------- |
| Performance    | Search results should normally load within 2 seconds under pilot load |
| Responsiveness | Mobile, tablet and desktop support                                    |
| Security       | Password hashing, secure authentication and authorization             |
| Privacy        | Minimize collection and exposure of personal data                     |
| Scalability    | County and town expansion without schema redesign                     |
| Availability   | Target 99.5% monthly availability after production stabilization      |
| Images         | Optimized uploads and thumbnail generation                            |
| Search         | Pagination and indexed database queries                               |
| Reliability    | Backups and tested recovery procedures                                |
| Accessibility  | Keyboard-accessible controls and readable interfaces                  |

Since this is Kenya-focused, we should also plan for the Data Protection Act 2019, applicable ODPC requirements, consent, retention policies and controlled access to identity documents.

# **9. Development roadmap**

I recommend an eight-week development cycle, followed by an actual pilot.

## **Eight-week development plan**

Proposed schedule, assuming consistent development time.

1. **Week 1 — Foundation**
   - Initialize React and Express.
   - Configure PostgreSQL.
   - Create migrations.
   - Implement authentication.
   - Implement role-based access control.

   Deliverable: Working user accounts
2. **Week 2 — Property management**
   - Advertiser dashboard.
   - Property creation.
   - Unit management.
   - Image uploads.
   - Location management.

   Deliverable: Advertisers can publish submissions
3. **Week 3 — Property discovery**
   - Search interface.
   - Search filters.
   - Sorting and pagination.
   - Property details.
   - Public browsing.

   Deliverable: Functional property marketplace
4. **Week 4 — Tenant functionality**
   - Saved properties.
   - Inquiries.
   - Housing requests.
   - Advertiser inquiry management.

   Deliverable: Tenant-to-advertiser interaction
5. **Week 5 — Verification**
   - Advertiser verification.
   - Authorization records.
   - Verification requests.
   - Field verifier interface.
   - Administrator approval.

   Deliverable: Verification workflow
6. **Week 6 — Administration**
   - Moderation dashboard.
   - Complaint management.
   - Duplicate detection.
   - Listing expiration.
   - Audit logs.

   Deliverable: Operational administration
7. **Week 7 — Testing**
   - API tests.
   - Authentication tests.
   - Permission tests.
   - Search performance.
   - Security checks.
   - Mobile responsiveness.

   Deliverable: Tested release candidate
8. **Week 8 — Deployment**
   - Production deployment.
   - Database backup.
   - Domain and SSL.
   - Monitoring.
   - Initial advertiser onboarding.

   Deliverable: Live MVP

## **10. Features deliberately excluded from the MVP**

We need to control scope.

| Feature                               | Decision |
| ------------------------------------- | -------- |
| Native Android application            | Later    |
| Native iOS application                | Later    |
| AI-powered recommendations            | Later    |
| Automated rent payments               | Later    |
| Tenant credit scoring                 | Excluded |
| Full property management accounting   | Later    |
| Automated lease generation            | Later    |
| Advanced messaging system             | Later    |
| Nationwide field-verification network | Later    |
| Real-time map-based search            | Later    |

The initial product will still support maps or location information where useful, but we should not spend the first development cycle building an advanced geographical search engine.

# **11. Pilot launch and validation**

The development team should not wait until the entire platform is complete to test the business.

### **Pilot objectives**

**Initial pilot targets**

# **100**

Genuine active listings

# **30**

Verified advertisers

# **50**

Monthly inquiries

# **10**

Tracked successful matches

Initial validation targets, not guaranteed results.

### **How we know the MVP is working**

Measure:

- Number of genuinely available units.
- Percentage of listings with current availability confirmation.
- Number of verified advertisers.
- Search-to-inquiry conversion.
- Inquiry response rate.
- Number of viewings arranged.
- Number of successful tenant-property matches.
- Number of repeat advertisers.

The most valuable early evidence will be actual tenants finding and renting houses through the platform.

# **12. Estimated operating budget**

[Guessing] These are planning allowances rather than supplier quotations. They assume you build the software yourself and initially operate in one university town.

| Item                       | Initial allowance    |
| -------------------------- | -------------------- |
| Domain                     | KSh 1,500            |
| Hosting                    | KSh 0–3,000          |
| Database                   | KSh 0 initially      |
| Image storage              | KSh 0 initially      |
| Transport for verification | KSh 3,000            |
| Marketing and onboarding   | KSh 2,000            |
| Miscellaneous              | KSh 1,500            |
| **Total**                  | **KSh 8,000–11,000** |

This excludes your own development time, business registration, legal expenses and any paid verification personnel. Free hosting tiers also have usage limitations.

The important point is that the first version can be built without spending heavily on infrastructure.

# **13. Final product acceptance checklist**

Before we call the MVP ready for pilot deployment:

**MVP readiness**

# **0/18**

A user can register and log in.

Role-based permissions work correctly.

Landlords can create properties and units.

Agents can submit authorization evidence.

Property photographs upload successfully.

Tenants can browse without registering.

Search filters return correct results.

Tenants can save properties and submit inquiries.

Tenants can publish housing requests.

Administrators can approve and reject listings.

Field verifiers can submit inspection reports.

Verification labels show exactly what was checked.

Listings expire or become unconfirmed according to the freshness rules.

Advertisers can update availability.

Users can report suspicious listings.

Database backups and recovery have been tested.

Mobile interface works correctly.

Security and privacy checks are complete.

Reset checklist

