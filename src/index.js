const path = require("node:path");

const {
    startOrganizer,
    stopOrganizer
} = require("./organizer");

const downloadFolder = String.raw`C:\Users\HP\Downloads`;

startOrganizer(downloadFolder);