import { createBrowserRouter } from "react-router-dom";
import { RootLayout } from "./RootLayout";
import { UserDirectoryPage } from "@/features/users/components/UserDirectoryPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [{ index: true, element: <UserDirectoryPage /> }],
  },
]);
