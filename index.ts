const express = require("express");
const app = express();
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const process = require('node:process');

app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"],
    },
});

process.on('uncaughtException', (err, origin) => {
 
});

let sysChannels: any = {};
let userChannels: any = [];

io.on("connection", (socket) => {
    //console.log(`User Connected: ${socket.id}`);

    // const { channel, channelnotify, uid } = socket.handshake.query;

    //socket.join(channel);
    //socket.join(channelnotify);

    ///app.set('WebSocket', socket)

    // console.log('chnanels', channel, channelnotify);

    //io.to(channel).emit('onlineuser', channel, userChannels[channel]);

    socket.on("join_user", (rm, exd) => {
        try{
            socket.join(rm);
            //console.log(`User with ID: ${socket.id} joined room: ${rm}`);

            if(userChannels.filter((x : any) => x.channel == rm && x.id == exd).length > 0){
                io.to(rm).emit('logincheck', rm, exd);
            }
        
            userChannels = [...userChannels, { socketid : socket.id, id : exd, channel : rm }];

            if (sysChannels[rm] == undefined)
                sysChannels = { ...sysChannels, [rm]: [{ socketid : socket.id, id : exd }] }
            else {
                if (!sysChannels[rm].includes(exd))
                    sysChannels[rm] = [...sysChannels[rm], { socketid : socket.id, id : exd }];
            }

            io.to(rm).emit('onlineuser', rm, [...new Set(sysChannels[rm].map((x : any) => x.id))]);
        }
        catch{

        }
    });

    socket.on("leave_user", (rm, exd) => {
        try{

            sysChannels[rm] = sysChannels[rm].filter((x : any) => x.id != exd || x.socketid != socket.id );
            userChannels = userChannels.filter((x : any) => (x.socketid != socket.id || x.channel != rm || x.id != exd));
            
            io.to(rm).emit('onlineuser', rm, [...new Set(sysChannels[rm].map((x : any) => x.id))]);

            socket.leave(rm);
        }
        catch{

        }
    });

    socket.on("join_room", (rm, exd) => {
        try{
            socket.join(rm);

            userChannels = [...userChannels, { socketid : socket.id, id : exd, channel : rm }];
        }
        catch{

        }
    });

    socket.on("leave_room", (rm, exd) => {
        try{
            socket.leave(rm);
        
            userChannels = userChannels.filter((x : any) => (x.socketid != socket.id || x.channel != rm || x.id != exd));
        }
        catch{

        }
    });

    socket.on("send_notification", (ch, data) => {
        io.to(ch).emit("receive_notification", data);
    });

    socket.on("disconnect", () => {
        try{
            const ch = userChannels.filter((x : any) => x.socketid == socket.id && x.channel.includes('user-online'))
            //console.log('disconnect1', ch);
            ch.forEach(project => {
                
                // if(project.channel.includes('user-online')){
                    sysChannels[project.channel] =  sysChannels[project.channel].filter((x : any) => x.id != project.id && x.socketid != project.socketid);

                    io.to(project.channel).emit('onlineuser', project.channel, [...new Set(sysChannels[project.channel].map((x : any) => x.id))])
                // }
            });

            userChannels = userChannels.filter((x : any) => x.socketid != socket.id);
        }
        catch{

        }
    });
});

app.post('/reset', async (req, res) => {

    userChannels = [];
    sysChannels = {};
   return res.sendStatus(200)
});

app.get('/getdata', async (req, res) => {

    return res.json({ userChannels : userChannels , sysChannels : sysChannels })
});

app.post('/broadcast', async (req, res) => {
    try{
        var params = req.body;

        //console.log("params", params);
    
        // if (params.channel && params.message) {
        //     var socket = app.get('WebSocket')
        io.to(params.channel).emit('receive_notification', params)
        //     returnResp = { 'status': true, 'message': 'Broadcast success' }
        // } else {
        //     returnResp = { 'status': false, 'message': 'Invalid Request' }
        // }
    }
    catch{

    }

   return res.sendStatus(200)
});

server.listen(3001, () => {
    console.log("SERVER RUNNING ON : 3001");
});
