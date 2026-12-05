import { redirect } from "next/navigation";

/** /lms/console → the admin portal (middleware sends signed-out visitors to the console login). */
export default function ConsoleHome() {
  redirect("/lms/admin");
}
