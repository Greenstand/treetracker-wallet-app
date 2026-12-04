"use client";
import React from "react";
import Image from "next/image";
import { withBasePath } from "@/utils/basePath";

export default function HeaderLogo() {
  return (
    <Image
      src={withBasePath("/assets/images/greenstand-logo.svg")}
      alt="Tree Trader Logo"
      width={50}
      height={50}
      style={{ objectFit: "contain" }}
    />
  );
}
