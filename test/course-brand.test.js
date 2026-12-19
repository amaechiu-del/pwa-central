import test from "node:test";
import assert from "node:assert/strict";
import {createCourseBrand} from "../src/course-brand.js";
test("default brand",()=>assert.equal(createCourseBrand().name,"DomisLink"));
test("reject CSS injection",()=>assert.throws(()=>createCourseBrand({primary:"red;display:none"})));
test("reject insufficient contrast",()=>assert.throws(()=>createCourseBrand({foreground:"#ffffff"})));
