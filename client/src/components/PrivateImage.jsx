import { useEffect, useState } from "react";
import api from "../services/api";

// Fetch private user uploads with the normal bearer-token API client.
export default function PrivateImage({ path, alt = "", ...props }) {
  const [image, setImage] = useState({ path: "", src: "" });

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    const filename = String(path || "").split("/").pop();

    if (!filename) return undefined;

    api.get(`/files/${encodeURIComponent(filename)}`, { responseType: "blob" })
      .then(({ data }) => {
        objectUrl = URL.createObjectURL(data);
        if (active) setImage({ path, src: objectUrl });
        else URL.revokeObjectURL(objectUrl);
      })
      .catch(() => {
        if (active) setImage({ path, src: "" });
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path]);

  if (!image.src || image.path !== path) return null;
  return <img src={image.src} alt={alt} {...props} />;
}
