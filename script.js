var canvas = document.getElementById("renderCanvas");
var engine = new BABYLON.Engine(canvas, true);
var scene = null;

let cylinderCenter = new BABYLON.Vector3(0, 0, 0);
let cylinderAxis = new BABYLON.Vector3(0, 1, 0);
let cylinderRadius = 2.0;
let cylinderHeight = 5.0;
let testPoint = new BABYLON.Vector3(2, 2.5, 0);

let cylinder = null;
let pointSphere = null;
let centerSphere = null;
let resultIndicator = null;

function initializeUI() {
    const updateBtn = document.getElementById("updateBtn");
    if (updateBtn) {
        updateBtn.addEventListener('click', updateFromForm);
    }
}

function updateFromForm() {
    const centerX = parseFloat(document.getElementById("center-x").value) || 0;
    const centerY = parseFloat(document.getElementById("center-y").value) || 0;
    const centerZ = parseFloat(document.getElementById("center-z").value) || 0;
    
    const axisX = parseFloat(document.getElementById("axis-x").value) || 0;
    const axisY = parseFloat(document.getElementById("axis-y").value) || 0;
    const axisZ = parseFloat(document.getElementById("axis-z").value) || 1;
    
    const radius = parseFloat(document.getElementById("radius").value) || 2;
    const height = parseFloat(document.getElementById("height").value) || 5;
    
    const pointX = parseFloat(document.getElementById("point-x").value) || 0;
    const pointY = parseFloat(document.getElementById("point-y").value) || 0;
    const pointZ = parseFloat(document.getElementById("point-z").value) || 0;
    
    cylinderCenter = new BABYLON.Vector3(centerX, centerZ, centerY);
    cylinderAxis = new BABYLON.Vector3(axisX, axisZ, axisY);
    cylinderRadius = Math.max(0.1, radius);
    cylinderHeight = Math.max(0.1, height);
    testPoint = new BABYLON.Vector3(pointX, pointZ, pointY);
    
    if (scene) {
        updateSceneVisuals(true);
    }
}

function updateSceneVisuals(updateCylinderGeometry = true) {
    if (!cylinder || !pointSphere || !centerSphere) return;
    
    centerSphere.position = cylinderCenter.clone();
    pointSphere.position = testPoint.clone();
    
    if (updateCylinderGeometry) {
        updateCylinder();
    } else {
        updateCylinderPosition();
    }
    
    var result = checkPointOnCylinderSurface(
        cylinderCenter.clone(), 
        cylinderAxis.clone(), 
        cylinderRadius, 
        cylinderHeight, 
        testPoint.clone()
    );
    
    if (result.isOnSurface) {
        resultIndicator.position = testPoint.clone();
        resultIndicator.setEnabled(true);
    } else {
        resultIndicator.setEnabled(false);
    }
    
    updateInfoPanel(result);
}

function updateCylinderPosition() {
    if (!cylinder) return;
    
    var direction = cylinderAxis.clone().normalize();
    var cylinderCenterPos = cylinderCenter.clone().add(direction.clone().scale(cylinderHeight / 2));
    cylinder.position = cylinderCenterPos;
    
    var up = new BABYLON.Vector3(0, 1, 0);
    var rotationAxis = BABYLON.Vector3.Cross(up, direction);
    var angle = Math.acos(BABYLON.Vector3.Dot(up, direction));
    if (rotationAxis.length() > 0.001) {
        cylinder.rotationQuaternion = BABYLON.Quaternion.RotationAxis(rotationAxis, angle);
    } else {
        cylinder.rotationQuaternion = null;
    }
}

function updateCylinder() {
    if (!cylinder || !scene) return;
    
    cylinder.dispose();
    cylinder = BABYLON.MeshBuilder.CreateCylinder("cylinder", {
        height: cylinderHeight,
        diameter: cylinderRadius * 2
    }, scene);
    
    var direction = cylinderAxis.clone().normalize();
    var cylinderCenterPos = cylinderCenter.clone().add(direction.clone().scale(cylinderHeight / 2));
    cylinder.position = cylinderCenterPos;
    
    var up = new BABYLON.Vector3(0, 1, 0);
    var rotationAxis = BABYLON.Vector3.Cross(up, direction);
    var angle = Math.acos(BABYLON.Vector3.Dot(up, direction));
    if (rotationAxis.length() > 0.001) {
        cylinder.rotationQuaternion = BABYLON.Quaternion.RotationAxis(rotationAxis, angle);
    } else {
        cylinder.rotationQuaternion = null;
    }
    
    var cylinderMat = new BABYLON.StandardMaterial("cylinderMat", scene);
    cylinderMat.diffuseColor = new BABYLON.Color3(0.8, 0.8, 0.8);
    cylinderMat.alpha = 0.5;
    cylinderMat.wireframe = true;
    cylinder.material = cylinderMat;
}

function checkPointOnCylinderSurface(C, A, R, H, P) {
    const EPS = 1e-6;
    
    const result = {
        isOnSurface: false,
        distanceToAxis: null,
        projectionHeight: null,
        details: {}
    };
    
    const C_clone = C.clone();
    const A_clone = A.clone();
    const P_clone = P.clone();
    
    const CP = P_clone.subtract(C_clone);
    result.details.cp = CP.clone();
    
    const AC = A_clone.clone();
    const cross = BABYLON.Vector3.Cross(AC, CP);
    const crossLength = cross.length();
    const acLength = AC.length();
    
    if (acLength < EPS) {
        return result;
    }
    
    const distanceToAxis = crossLength / acLength;
    result.distanceToAxis = distanceToAxis;
    result.details.distanceToAxis = distanceToAxis;
    
    const isOnInfiniteCylinder = Math.abs(distanceToAxis - R) < EPS;
    result.details.isOnInfiniteCylinder = isOnInfiniteCylinder;
    
    const axisNorm = AC.clone().normalize();
    const dotProduct = BABYLON.Vector3.Dot(CP, axisNorm);
    const projection = axisNorm.clone().scale(dotProduct);
    const signedHeight = dotProduct;
    result.projectionHeight = signedHeight;
    result.details.projectionHeight = signedHeight;
    result.details.projection = projection.clone();
    
    const isWithinHeight = signedHeight >= -EPS && signedHeight <= H + EPS;
    result.details.isWithinHeight = isWithinHeight;
    
    let isOnBase = false;
    
    if (Math.abs(signedHeight) < EPS) {
        const distanceToBaseCenter = CP.length();
        if (distanceToBaseCenter <= R + EPS) {
            isOnBase = true;
        }
    }
    
    if (Math.abs(signedHeight - H) < EPS) {
        const topBaseCenter = C_clone.clone().add(axisNorm.clone().scale(H));
        const CP_top = P_clone.clone().subtract(topBaseCenter);
        const distanceToTopBaseCenter = CP_top.length();
        if (distanceToTopBaseCenter <= R + EPS) {
            isOnBase = true;
        }
    }
    
    result.isOnSurface = (isOnInfiniteCylinder && isWithinHeight) || isOnBase;
    result.details.isOnBase = isOnBase;
    
    return result;
}

function createInteractiveScene() {
    var scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color3(0.91, 0.91, 0.91);
    
    var camera = new BABYLON.ArcRotateCamera("camera", -Math.PI / 3, Math.PI / 3, 15, BABYLON.Vector3.Zero(), scene);
    camera.attachControl(canvas, true);
    camera.lowerRadiusLimit = 8;
    camera.upperRadiusLimit = 20;
    
    var light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), scene);
    light.intensity = 0.7;
    
    createCoordinateSystem(scene);
    
    var ground = BABYLON.MeshBuilder.CreateGround("ground", {width: 100, height: 100, subdivisions: 30}, scene);
    ground.position.y = -10;
    var groundMat = new BABYLON.StandardMaterial("groundMat", scene);
    groundMat.diffuseColor = new BABYLON.Color3(0.5, 0.5, 0.5);
    groundMat.alpha = 0.3;
    groundMat.wireframe = true;
    ground.material = groundMat;
    
    cylinder = BABYLON.MeshBuilder.CreateCylinder("cylinder", {
        height: cylinderHeight,
        diameter: cylinderRadius * 2
    }, scene);
    
    var direction = cylinderAxis.clone().normalize();
    var cylinderCenterPos = cylinderCenter.clone().add(direction.clone().scale(cylinderHeight / 2));
    cylinder.position = cylinderCenterPos;
    
    var up = new BABYLON.Vector3(0, 1, 0);
    var rotationAxis = BABYLON.Vector3.Cross(up, direction);
    var angle = Math.acos(BABYLON.Vector3.Dot(up, direction));
    if (rotationAxis.length() > 0.001) {
        cylinder.rotationQuaternion = BABYLON.Quaternion.RotationAxis(rotationAxis, angle);
    } else {
        cylinder.rotationQuaternion = null;
    }
    
    var cylinderMat = new BABYLON.StandardMaterial("cylinderMat", scene);
    cylinderMat.diffuseColor = new BABYLON.Color3(0.8, 0.8, 0.8);
    cylinderMat.alpha = 0.5;
    cylinderMat.wireframe = true;
    cylinder.material = cylinderMat;
    
    pointSphere = BABYLON.MeshBuilder.CreateSphere("testPoint", { diameter: 0.4 }, scene);
    pointSphere.position = testPoint.clone();
    var pointMat = new BABYLON.StandardMaterial("pointMat", scene);
    pointMat.diffuseColor = new BABYLON.Color3(0.5, 0, 1);
    pointMat.emissiveColor = new BABYLON.Color3(0.3, 0, 0.6);
    pointSphere.material = pointMat;
    
    centerSphere = BABYLON.MeshBuilder.CreateSphere("center", { diameter: 0.3 }, scene);
    centerSphere.position = cylinderCenter.clone();
    var centerMat = new BABYLON.StandardMaterial("centerMat", scene);
    centerMat.diffuseColor = new BABYLON.Color3(1, 0, 0.5);
    centerMat.emissiveColor = new BABYLON.Color3(0.5, 0, 0.25);
    centerSphere.material = centerMat;
    
    resultIndicator = BABYLON.MeshBuilder.CreateSphere("resultIndicator", { diameter: 0.5 }, scene);
    resultIndicator.setEnabled(false);
    var resultMat = new BABYLON.StandardMaterial("resultMat", scene);
    resultMat.diffuseColor = new BABYLON.Color3(1, 1, 0);
    resultMat.emissiveColor = new BABYLON.Color3(0.9, 0.9, 0);
    resultIndicator.material = resultMat;
    
    function updateScene() {
        pointSphere.position = testPoint.clone();
        centerSphere.position = cylinderCenter.clone();
        updateCylinderPosition();
        
        var result = checkPointOnCylinderSurface(
            cylinderCenter.clone(), 
            cylinderAxis.clone(), 
            cylinderRadius, 
            cylinderHeight, 
            testPoint.clone()
        );
        
        if (result.isOnSurface) {
            resultIndicator.position = testPoint.clone();
            resultIndicator.setEnabled(true);
        } else {
            resultIndicator.setEnabled(false);
        }
        
        updateInfoPanel(result);
    }
    
    scene.registerBeforeRender(updateScene);
    updateInfoPanel(null);
    
    return scene;
}

function updateInfoPanel(result) {
    if (result) {
        var resultEl = document.getElementById("result");
        if (resultEl) {
            if (result.isOnSurface) {
                resultEl.textContent = "ДА";
                resultEl.style.color = "#4CAF50";
            } else {
                resultEl.textContent = "НЕТ";
                resultEl.style.color = "#f44336";
            }
        }
        
        var distanceEl = document.getElementById("distance-to-axis");
        if (distanceEl) {
            if (result.distanceToAxis !== null) {
                distanceEl.textContent = result.distanceToAxis.toFixed(4) + " (R = " + cylinderRadius.toFixed(2) + ")";
                if (Math.abs(result.distanceToAxis - cylinderRadius) < 1e-6) {
                    distanceEl.style.color = "#4CAF50";
                } else {
                    distanceEl.style.color = "#f44336";
                }
            } else {
                distanceEl.textContent = "-";
            }
        }
        
        var heightEl = document.getElementById("projection-height");
        if (heightEl) {
            if (result.projectionHeight !== null) {
                heightEl.textContent = result.projectionHeight.toFixed(4) + " (0 ≤ h ≤ " + cylinderHeight.toFixed(2) + ")";
                if (result.projectionHeight >= 0 && result.projectionHeight <= cylinderHeight) {
                    heightEl.style.color = "#4CAF50";
                } else {
                    heightEl.style.color = "#f44336";
                }
            } else {
                heightEl.textContent = "-";
            }
        }
    } else {
        var resultEl = document.getElementById("result");
        if (resultEl) {
            resultEl.textContent = "ПРОВЕРКА...";
            resultEl.style.color = "#888";
        }
    }
}

function createCoordinateSystem(scene) {
    var axisLength = 5;
    var axisWidth = 0.05;
    
    var xAxis = BABYLON.MeshBuilder.CreateCylinder("xAxis", { height: axisLength, diameter: axisWidth }, scene);
    xAxis.rotation.z = -Math.PI / 2;
    xAxis.position.x = axisLength / 2;
    var matX = new BABYLON.StandardMaterial("matX", scene);
    matX.diffuseColor = new BABYLON.Color3(1, 0, 0);
    xAxis.material = matX;
    
    var yAxis = BABYLON.MeshBuilder.CreateCylinder("yAxis", { height: axisLength, diameter: axisWidth }, scene);
    yAxis.position.y = axisLength / 2;
    var matY = new BABYLON.StandardMaterial("matY", scene);
    matY.diffuseColor = new BABYLON.Color3(0, 1, 0);
    yAxis.material = matY;
    
    var zAxis = BABYLON.MeshBuilder.CreateCylinder("zAxis", { height: axisLength, diameter: axisWidth }, scene);
    zAxis.rotation.x = Math.PI / 2;
    zAxis.position.z = axisLength / 2;
    var matZ = new BABYLON.StandardMaterial("matZ", scene);
    matZ.diffuseColor = new BABYLON.Color3(0, 0, 1);
    zAxis.material = matZ;
}
initializeUI();
scene = createInteractiveScene();
engine.runRenderLoop(function() { if (scene) scene.render(); });
window.addEventListener("resize", function() { engine.resize(); });
