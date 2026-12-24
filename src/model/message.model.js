import{Schema,model} from "mongoose";
const schema=new Schema({

    receiver:{
        type:Schema.Types.ObjectId,
        ref:"User",
        required:true,
        index:true
    },
    content:{
        type:String,
        minlength:1,
        maxlength:1000,
        required:function(){
            return !this.attachment || this.attachment.length === 0;
        }
    },
    attachment:[{
        secure_url:String,
        public_id:String,
        storage:String
    }],
    sender:{
        type:Schema.Types.ObjectId,
        ref:"User",

    }
},{timestamps:true});
schema.index({ receiver: 1, createdAt: -1 });
const Message=model("Message",schema);
export default Message;
