import test from "node:test";
import assert from "node:assert/strict";
import {dispatchBuilder} from "../src/builder-dispatch.js";
function fixture(){const calls=[];return {calls,args:{job:{jobId:"j",kind:"lesson",status:"queued",executionAuthorized:true,dependsOn:[]},dependencies:new Map(),ownerId:"builder",authorize:async()=>true,leases:{acquire:async()=>({token:"t"}),release:async()=>calls.push("release"),markForReview:async()=>true},results:{complete:async()=>({accepted:true})},executors:new Map([["lesson",async()=>({publicationAllowed:false,reviewStatus:"pending"})]])}};}
test("authorized draft completes and releases lease",async()=>{const {args,calls}=fixture();assert.equal((await dispatchBuilder(args)).status,"completed");assert.deepEqual(calls,["release"]);});
test("authorization denied before execution",async()=>{const {args,calls}=fixture();args.authorize=async()=>false;assert.equal((await dispatchBuilder(args)).status,"authorization-required");assert.deepEqual(calls,[]);});
test("unavailable lease prevents execution",async()=>{const {args}=fixture();args.leases.acquire=async()=>null;assert.equal((await dispatchBuilder(args)).status,"lease-unavailable");});
test("invalid output goes to review",async()=>{const {args}=fixture();args.executors.set("lesson",async()=>({publicationAllowed:true}));assert.equal((await dispatchBuilder(args)).status,"review-required");});
