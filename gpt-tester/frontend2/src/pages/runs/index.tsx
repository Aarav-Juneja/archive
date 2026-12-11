import Create from "./create";
import Runs from "./root";
import View from "./view";

export const routes = [
    { path: "/runs/", element: <Runs /> },
    { path: "/runs/create", element: <Create />, loader: Create.loader, action: Create.action },
    { path: "/runs/view/:id", element: <View />, loader: View.loader },
];

export default routes;
