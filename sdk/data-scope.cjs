"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ensembles/lesson/shared/application-data-scope.ts
var application_data_scope_exports = {};
__export(application_data_scope_exports, {
  applicationDataRoot: () => applicationDataRoot,
  validateApplicationDataScope: () => validateApplicationDataScope
});
module.exports = __toCommonJS(application_data_scope_exports);
var import_node_path = __toESM(require("node:path"), 1);
var segment = (value) => {
  if (!/^[-a-zA-Z0-9_]+$/.test(value)) throw Error("application_data_scope_invalid");
  return value;
};
function applicationDataRoot(input) {
  segment(input.sourceId);
  segment(input.schoolId);
  if (input.mode === "shared") return import_node_path.default.join(input.sourceRoot, "shared-data");
  if (!input.classId) throw Error("application_class_required");
  return import_node_path.default.join(input.schoolRoot, segment(input.schoolId), "lesson-data", segment(input.sourceId), "classes", segment(input.classId));
}
function validateApplicationDataScope(context, sourceId, sourceRoot, schoolRoot) {
  const scope = context.dataScope;
  if (!scope) {
    if (context.student || context.teacher) throw Error("application_identity_scope_missing");
    return;
  }
  if (!schoolRoot || !["class", "shared"].includes(scope.mode)) throw Error("application_data_scope_invalid");
  if (context.studentEntry?.dataMode !== scope.mode) throw Error("application_data_mode_invalid");
  if (scope.dataRoot !== applicationDataRoot({ ...scope, sourceId, sourceRoot, schoolRoot })) throw Error("application_data_scope_invalid");
  if (context.student?.schoolId && context.student.schoolId !== scope.schoolId) throw Error("application_student_scope_invalid");
  if (context.student?.kind === "guest" && !context.studentEntry.guestEnabled) throw Error("application_guest_disabled");
  if (scope.mode === "shared" && (scope.classId !== null || scope.classIds !== null || context.teacher && context.teacher.classIds !== null)) throw Error("application_shared_scope_invalid");
  if (scope.mode === "class") {
    if (!scope.classId || scope.classIds?.length !== 1 || scope.classIds[0] !== scope.classId) throw Error("application_class_scope_invalid");
    if (context.student && (context.student.schoolId !== scope.schoolId || context.student.classId !== scope.classId)) throw Error("application_student_scope_invalid");
    if (context.teacher && (context.teacher.classIds?.length !== 1 || context.teacher.classIds[0] !== scope.classId)) throw Error("application_teacher_scope_invalid");
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  applicationDataRoot,
  validateApplicationDataScope
});
