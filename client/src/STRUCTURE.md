# Client source structure

- `App.jsx` — application shell, navigation, shared state and page selection. It owns the favourites and notifications lists because the navigation badge is rendered here.
- `pages/` — one file per main page (`Home`, `University`, `Guide`, `Housing`, `AccommodationDetails`, `Announcements`, `Notifications`, `Profile`, `Admin`). `Housing` renders both the accommodation list and the Favourites page, switched by a `favourites` prop.
- `components/` — `FavouriteButton` (the heart control used on cards and on the detail page).
- `components/auth/` — sign-in prompt and authentication modal.
- `components/layout/` — reusable page layout elements.
- `constants/` — navigation and authentication constants. The order of `sections` is the navigation order.
- `data/` — campus catalog data.
- `utils/` — shared formatting helpers.

Most pages are presentational and receive data as props. `Admin`, `Announcements` and `AccommodationDetails` fetch their own data in a `useEffect` with an `active` cleanup flag.

Each page/component is imported by `App.jsx`; the existing API client and stylesheet remain in place.
