const fs = require('fs');

const parsedData = JSON.parse(fs.readFileSync('parsed_data.json', 'utf8'));
const targetPath = 'src/data/facilities.js';
let facilitiesJs = fs.readFileSync(targetPath, 'utf8');

const replaceConst = (content, constName, newData) => {
    const regex = new RegExp(`export const ${constName} = \\[[\\s\\S]*?\\];`, 'm');
    const newStr = `export const ${constName} = ${JSON.stringify(newData, null, 4)};`;
    return content.replace(regex, newStr);
};

facilitiesJs = replaceConst(facilitiesJs, 'ARMY_SCHOOLS', parsedData.schools);
facilitiesJs = replaceConst(facilitiesJs, 'MILITARY_HOSPITALS', parsedData.hospitalsData);
facilitiesJs = replaceConst(facilitiesJs, 'CANTEENS', parsedData.canteensData);

fs.writeFileSync(targetPath, facilitiesJs);
console.log('Updated src/data/facilities.js successfully.');
